# Common CI baseline

The baseline standardizes outcomes and evidence, not frameworks or script names. Machine policy: [`ci-baseline.json`](ci-baseline.json).

Required gates are install, lint, typecheck where typed code exists, unit tests for executable code, production build for deployables, dependency audit, and secret scan. Documentation metadata becomes required after declared adoption. Accessibility is required for UI; RTL is required for bilingual UI.

Gate names should be stable nouns (`lint`, `typecheck`, `test`, `build`, `audit`, `secret-scan`, `docs`, `accessibility`, `rtl`). Evidence must identify commit, command/tool, result, timestamp, and exception reference. Optional coverage and performance gates are encouraged.

Exceptions are time-bound HQ risk records with an accountable owner, reason, compensating control, expiry date, and approval. Unknown or missing evidence is not passing.
