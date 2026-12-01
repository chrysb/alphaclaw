const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { patchDoctorConfigRepair } = require("../../lib/server/openclaw-doctor-compat");
const { findOpenclawPackage } = require("../../lib/server/openclaw-doctor-preflight");
const { runOpenclawDoctorPreflight } = require("../../lib/server/openclaw-doctor-preflight");

describe("OpenClaw 11.12 Doctor preparation compatibility", () => {
  it("wraps reference restoration in both deferred and preparation scopes", () => {
    const source = fs.readFileSync(path.join(findOpenclawPackage().dir,
      "dist/automatic-config-repair-O6pE635A.mjs"), "utf8");
    const result = patchDoctorConfigRepair(source);
    expect(result).toContain("await withPluginContracts(()=>__alphaclawPreparedRead(()=>restoreDoctorConfigEnvRefs(");
    expect(result).toContain('from"./plugin-setup-module-ClPG_aI5.mjs"');
    expect(source).not.toContain("__alphaclawPreparedRead");
    expect(() => patchDoctorConfigRepair(source + "\n")).toThrow("Unsupported OpenClaw");
  });
  it("does not transform an unknown module", () => {
    expect(() => patchDoctorConfigRepair("export {};")).toThrow("refusing compatibility shim");
  });
  it("enables the hook only for the 11.12 Doctor child, preserving other Node options", () => {
    const stateDir = fs.mkdtempSync(path.join(os.tmpdir(), "alphaclaw-doctor-hook-"));
    const configPath = path.join(stateDir, "openclaw.json");
    fs.writeFileSync(configPath, JSON.stringify({ meta: { lastTouchedVersion: "2026.10.2" } }));
    const exec = vi.fn();
    try {
      runOpenclawDoctorPreflight({ configPath, stateDir,
        env: { NODE_OPTIONS: "--no-warnings" }, execFileSyncImpl: exec,
        packageInfo: { dir: "/app/node_modules/openclaw", pkg: { version: "2026.11.12", bin: "openclaw.mjs" } },
      });
      expect(exec.mock.calls[0][2].env.NODE_OPTIONS).toContain("--no-warnings --import=file:");
      expect(exec.mock.calls[0][2].env.ALPHACLAW_DOCTOR_COMPAT_ROOT).toBe("/app/node_modules/openclaw");
      expect(exec.mock.calls[1][2].env.NODE_OPTIONS).toBe("--no-warnings");
      expect(exec.mock.calls[1][2].env.ALPHACLAW_DOCTOR_COMPAT_ROOT).toBeUndefined();
    } finally {
      fs.rmSync(stateDir, { recursive: true, force: true });
    }
  });
  it.each(["2026.11.11", "2026.11.13"])("leaves Doctor %s unchanged", (version) => {
    const stateDir = fs.mkdtempSync(path.join(os.tmpdir(), "alphaclaw-doctor-no-hook-"));
    const configPath = path.join(stateDir, "openclaw.json");
    fs.writeFileSync(configPath, "{}");
    const exec = vi.fn();
    try {
      runOpenclawDoctorPreflight({ configPath, stateDir, env: {}, execFileSyncImpl: exec,
        packageInfo: { dir: "/app/node_modules/openclaw", pkg: { version, bin: "openclaw.mjs" } },
      });
      expect(exec.mock.calls[0][2].env.NODE_OPTIONS).toBeUndefined();
      expect(exec.mock.calls[0][2].env.ALPHACLAW_DOCTOR_COMPAT_ROOT).toBeUndefined();
    } finally {
      fs.rmSync(stateDir, { recursive: true, force: true });
    }
  });
});
