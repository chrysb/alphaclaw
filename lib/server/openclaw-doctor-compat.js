const { createHash } = require("node:crypto");

const kSourceHash = "0c267fdb262dda9d28bd845094357dc5e7d9cd2a886f25509434c53de5d00285";
const kOriginal = "const d=t?restoreDoctorConfigEnvRefs(u,prepareDoctorConfigReferenceSource(e)):u;";
const kPrepared = "const d=t?await withPluginContracts(()=>__alphaclawPreparedRead(()=>restoreDoctorConfigEnvRefs(u,prepareDoctorConfigReferenceSource(e)))):u;";

// OpenClaw #203442: reference restoration consults a different Doctor contract
// surface from the one prepared earlier in planConfigRepair. Use the upstream
// preparation scope, including its custody/trust checks; do not suppress errors.
const patchDoctorConfigRepair = (source) => {
  const text = String(source);
  if (createHash("sha256").update(text).digest("hex") !== kSourceHash ||
      text.split(kOriginal).length !== 2) {
    throw new Error("Unsupported OpenClaw 2026.11.12 Doctor module; refusing compatibility shim");
  }
  return 'import{a as __alphaclawPreparedRead}from"./plugin-setup-module-ClPG_aI5.mjs";' +
    text.replace(kOriginal, kPrepared);
};

module.exports = { patchDoctorConfigRepair };
