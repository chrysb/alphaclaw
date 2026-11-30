# OpenClaw 2026.11.12 candidate validation

Validation for the AlphaClaw 0.9.38-beta.2 release candidate, advancing the exact
OpenClaw dependency to 2026.11.12. The authorized release scope is npm's beta
channel and the Railway template's beta branch, not a Railway runtime deployment
or production promotion.

## Changes

- Pin OpenClaw to 2026.11.12 and refresh the npm lockfile.
- Update real Doctor migration expectations to the candidate version.
- Accept both quoted and unquoted attachment filenames in the download test;
  the filename, attachment disposition, and response body remain asserted.
- Refresh compatible body-parser and follow-redirects dependencies to address
  reported advisories without forcing an OpenClaw downgrade or adding overrides.
- Match Supertest's loopback connection family to its actual server listener in
  test setup. The original IPv4 connection to an IPv6-bound server intermittently
  returned another local server's 404, including in a standalone Express probe.
  Matching the address family passed 5,000 consecutive standalone requests.

## Checks

- Runtime resolution: OpenClaw 2026.11.12, Express 5.3.0, body-parser 2.4.0,
  follow-redirects 1.16.3; no invalid dependency tree reported.
- Final Node 26.12.1 full run: 107 files, 805 tests passed, including all 13 real
  Doctor preflight/migration tests (179.24 seconds).
- Final Node 24.22.1 full run: 107 files, 805 tests passed, including all 13 real
  Doctor preflight/migration tests (178.20 seconds).
- Both final runs include the compatible dependency refresh, corrected attachment
  assertion, and test-only address-family correction.
- Setup UI build and git whitespace checks passed.
- After the compatible refresh, production dependency audit reports 18 advisory
  entries (17 moderate, 1 high). The remaining high entry is undici 6.29.0
  inside OpenClaw's bundled npm dependency, not the active undici 8.12.3 runtime.
  No claim of exploitability or clearance is made.

## Runtime validation not performed

- Railway authentication and Docker are available, but no identifiable active
  beta Railway service was found. No remote state was copied or changed.
- No copied-state container migration, authenticated channel smoke test, or soak
  was performed. The user clarified that runtime deployment and state copying
  are outside this beta publication task.
- Inspect copied state for the outstanding legacy Codex assignment/config/vector
  store migration conditions; successful synthetic migrations do not clear them.
- Verify rollback/recovery and resource stability before production promotion.

These test results do not establish Railway deployment validation or production
promotion readiness. Production remains unchanged.
