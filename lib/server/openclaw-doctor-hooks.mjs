import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import compat from "./openclaw-doctor-compat.js";

// Transform only the exact pinned core module, in memory, for this Doctor child.
// Neither installed package files nor the Gateway process are modified.
const root = process.env.ALPHACLAW_DOCTOR_COMPAT_ROOT;
if (root) {
  const target = path.join(root, "dist", "automatic-config-repair-O6pE635A.mjs");
  registerHooks({
    load(url, context, nextLoad) {
      const result = nextLoad(url, context);
      if (url.startsWith("file:") && fileURLToPath(url) === target) {
        return { ...result, source: compat.patchDoctorConfigRepair(result.source) };
      }
      return result;
    },
  });
}
