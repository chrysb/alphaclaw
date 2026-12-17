const path = require("path");
const { kSetupDir, kRootDir } = require("../constants");
const { buildManagedPaths } = require("../internal-files-migration");
const { shouldSkipSystemCronInstall } = require("../../cli/git-runtime");

const kHourlyGitSyncTemplatePath = path.join(kSetupDir, "hourly-git-sync.sh");
const kSystemCronPath = "/etc/cron.d/openclaw-hourly-sync";
const kSystemCronConfigDir = "cron";
const kSystemCronConfigFile = "system-sync.json";
const kDefaultSystemCronSchedule = "0 * * * *";

const buildSystemCronFile = ({ schedule, scriptPath, rootDir = kRootDir }) =>
  [
    "SHELL=/bin/bash",
    "PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
    `ALPHACLAW_ROOT_DIR=${rootDir}`,
    `${schedule} root bash "${scriptPath}" >> /var/log/openclaw-hourly-sync.log 2>&1`,
    "",
  ].join("\n");

const installHourlyGitSyncScript = ({ fs, openclawDir }) => {
  try {
    const { internalDir, hourlyGitSyncPath } = buildManagedPaths({ openclawDir });
    const hourlyGitSyncScript = fs.readFileSync(kHourlyGitSyncTemplatePath, "utf8");
    fs.mkdirSync(internalDir, { recursive: true });
    fs.writeFileSync(hourlyGitSyncPath, hourlyGitSyncScript, { mode: 0o755 });
    console.log("[onboard] Installed deterministic hourly git sync script");
  } catch (e) {
    console.error("[onboard] Hourly git sync script install error:", e.message);
  }
};

const installHourlyGitSyncCron = async ({ fs, openclawDir }) => {
  try {
    const { hourlyGitSyncPath } = buildManagedPaths({ openclawDir });
    const configDir = `${openclawDir}/${kSystemCronConfigDir}`;
    const configPath = `${configDir}/${kSystemCronConfigFile}`;
    const config = { enabled: true, schedule: kDefaultSystemCronSchedule };
    fs.mkdirSync(configDir, { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

    if (shouldSkipSystemCronInstall()) {
      console.log(
        "[onboard] System cron install skipped by ALPHACLAW_SKIP_SYSTEM_CRON_INSTALL",
      );
      return false;
    }

    const cronContent = buildSystemCronFile({
      schedule: config.schedule,
      scriptPath: hourlyGitSyncPath,
    });
    fs.writeFileSync(kSystemCronPath, cronContent, { mode: 0o644 });
    console.log(`[onboard] Installed system cron job at ${kSystemCronPath} (${configPath})`);
    return true;
  } catch (e) {
    console.error("[onboard] System cron install error:", e.message);
    return false;
  }
};

module.exports = {
  buildSystemCronFile,
  installHourlyGitSyncScript,
  installHourlyGitSyncCron,
};
