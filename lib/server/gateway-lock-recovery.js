const { execFileSync } = require("node:child_process");

// Operator assertion, not automatic stale-lock detection: other containers can
// share state without sharing this process's PID namespace.
const recoverGatewayLockOnStart = ({ cliPath, env, execFileSyncImpl = execFileSync }) => {
  if (env.ALPHACLAW_RECOVER_GATEWAY_LOCK !== "1") return { recovered: false };
  const run = (args) => JSON.parse(execFileSyncImpl(process.execPath,
    [cliPath, "gateway", "recover-lock", ...args, "--json"], {
      env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 60_000,
    }));
  try {
    const inspection = run([]);
    if (inspection.present === false) return { recovered: false };
    if (inspection.present !== true ||
        !/^[a-f0-9]{64}$/.test(inspection.confirmation || "")) {
      throw new Error("Invalid Gateway lock inspection response");
    }
    const result = run(["--confirm", inspection.confirmation]);
    if (typeof result.recovered !== "boolean" || !Number.isInteger(result.removed)) {
      throw new Error("Invalid Gateway lock recovery response");
    }
    return result;
  } catch (cause) {
    // Do not echo command output: it may contain paths or private state details.
    throw new Error("Gateway lock recovery refused or failed. Verify that every Gateway sharing this state is stopped, then inspect with openclaw gateway recover-lock --json. No migration was attempted.", { cause });
  }
};

module.exports = { recoverGatewayLockOnStart };
