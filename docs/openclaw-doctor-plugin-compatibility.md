# OpenClaw 2026.11.12 Doctor plugin preparation

OpenClaw issue #203442 affects automatic repair of retired configuration when
an installed npm plugin supplies Doctor contracts. `restoreDoctorConfigEnvRefs`
can load a contract without the preparation scope it requires, terminating the
migration before the Gateway starts.

AlphaClaw's 11.12 preflight loads a Node module hook **only in the Doctor child**.
It wraps that reference-restoration call in the existing deferred-plugin scope
and `withPreparedPluginSetupRead`. Upstream source custody, capability checks,
error handling and configuration migration remain in charge. No configuration
keys are discarded and Codex is not disabled.

The hook validates the exact published module's SHA-256 before transforming it
in memory. It never edits `node_modules`, and unknown module bytes fail closed.
It is not applied to other OpenClaw versions, config validation, or the Gateway.
Remove the workaround once a qualified upstream release includes the fix.

Reference: https://github.com/openclaw/openclaw/issues/203442
