const { recoverGatewayLockOnStart } = require("../../lib/server/gateway-lock-recovery");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { createHash } = require("node:crypto");
const { findOpenclawPackage, resolveOpenclawCliPath } = require("../../lib/server/openclaw-doctor-preflight");

describe("Gateway lock startup recovery", () => {
  it("recovers an unchanged legacy lock through the real OpenClaw CLI", () => {
    const stateDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "alphaclaw-lock-recovery-")));
    const configPath = path.join(stateDir, "openclaw.json");
    fs.writeFileSync(configPath, JSON.stringify({ gateway: { mode: "local" } }));
    const lockDir = path.join(stateDir, "tmp", `openclaw-${process.getuid()}`);
    fs.mkdirSync(lockDir, { recursive: true });
    const hash = createHash("sha256").update(configPath).digest("hex").slice(0, 8);
    const lockPath = path.join(lockDir, `gateway.${hash}.lock`);
    fs.writeFileSync(lockPath, JSON.stringify({ pid: 2147483647, createdAt: "2026-01-01T00:00:00Z", configPath, role: "gateway" }));
    try {
      expect(recoverGatewayLockOnStart({
        cliPath: resolveOpenclawCliPath(findOpenclawPackage()),
        env: { ...process.env, HOME: stateDir, OPENCLAW_HOME: stateDir,
          OPENCLAW_CONFIG_PATH: configPath, OPENCLAW_STATE_DIR: stateDir,
          VITEST: "", NODE_ENV: "production", ALPHACLAW_RECOVER_GATEWAY_LOCK: "1" },
      })).toMatchObject({ recovered: true });
      expect(fs.existsSync(lockPath)).toBe(false);
    } finally {
      fs.rmSync(stateDir, { recursive: true, force: true });
    }
  }, 60000);

  const confirmation = "a".repeat(64);
  const options = (execFileSyncImpl, enabled = "1") => ({
    cliPath: "/app/openclaw.mjs",
    env: { ALPHACLAW_RECOVER_GATEWAY_LOCK: enabled, OPENCLAW_STATE_DIR: "/data/.openclaw" },
    execFileSyncImpl,
  });
  it("does nothing without explicit operator authorization", () => {
    const exec = vi.fn();
    expect(recoverGatewayLockOnStart(options(exec, ""))).toEqual({ recovered: false });
    expect(exec).not.toHaveBeenCalled();
  });
  it("does not confirm when no lock is present", () => {
    const exec = vi.fn(() => JSON.stringify({ present: false }));
    expect(recoverGatewayLockOnStart(options(exec))).toEqual({ recovered: false });
    expect(exec).toHaveBeenCalledTimes(1);
  });
  it("uses the exact inspected fingerprint and the same state for recovery", () => {
    const exec = vi.fn()
      .mockReturnValueOnce(JSON.stringify({ present: true, confirmation }))
      .mockReturnValueOnce(JSON.stringify({ recovered: true, removed: 3 }));
    expect(recoverGatewayLockOnStart(options(exec))).toEqual({ recovered: true, removed: 3 });
    expect(exec.mock.calls[1][1]).toEqual(["/app/openclaw.mjs", "gateway", "recover-lock", "--confirm", confirmation, "--json"]);
    expect(exec.mock.calls[1][2]).toMatchObject({ env: options(exec).env, timeout: 60000 });
  });
  it.each(["not json", JSON.stringify({ present: true }), JSON.stringify({ present: "true", confirmation })])("fails closed on malformed inspection %s", (output) => {
    const exec = vi.fn(() => output);
    expect(() => recoverGatewayLockOnStart(options(exec))).toThrow("No migration was attempted");
    expect(exec).toHaveBeenCalledTimes(1);
  });
  it.each(["live lease", "changed heartbeat", "timeout"])("preserves upstream refusal: %s", (reason) => {
    const exec = vi.fn().mockReturnValueOnce(JSON.stringify({ present: true, confirmation }))
      .mockImplementationOnce(() => { throw new Error(reason); });
    expect(() => recoverGatewayLockOnStart(options(exec))).toThrow("recovery refused or failed");
    expect(exec).toHaveBeenCalledTimes(2);
  });
});
