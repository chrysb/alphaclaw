# Recovering a legacy Gateway lock during a container upgrade

An old persisted lock can lack PID-namespace evidence. A PID that is absent in
the new container is not proof that no other container uses the same state.
AlphaClaw therefore does not automatically delete or reclaim that lock.

After independently verifying that **all Gateways sharing the volume are
stopped**, set `ALPHACLAW_RECOVER_GATEWAY_LOCK=1` for one startup. AlphaClaw runs
OpenClaw's `gateway recover-lock --json`, then confirms the exact returned
fingerprint before any Doctor migration. OpenClaw rechecks the observation,
refuses live owner leases and known-live holders, and arbitrates state access.
Any refusal aborts startup without attempting migration. No lock is deleted
directly by AlphaClaw.

Remove this variable after successful recovery. Do not enable it in shared
templates or leave it enabled for ordinary restarts. Never use it while another
Gateway might still be serving the volume.

For manual recovery, use the same OpenClaw version, state directory and profile:

```
openclaw gateway recover-lock --json
openclaw gateway recover-lock --confirm <returned-fingerprint> --json
```

Then rerun Doctor and validate the migrated config. Lock recovery is not a
database repair and does not establish migration or channel readiness.
