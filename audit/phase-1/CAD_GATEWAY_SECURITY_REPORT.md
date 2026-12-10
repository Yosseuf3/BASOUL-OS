# CAD intake and gateway security

Phase 1 source remediation only. Status: PARTIAL. No push, PR, deployment, production SQL, database wake, credential rotation, store submission, paid build or purchase. Findings are tied to exact baseline lines; resulting commit/file hashes and full patches provide final-source locations.

Remediated BAS-OS-CAD-001, 002, 004 and BAS-OS-GATEWAY-001. Source: OS local result 20a573cebc61a842654d72de0edbf0962bc2244b; patches/BASOUL-OS.patch contains exact line changes.

The route validates the real bearer identity and active membership through authenticatedDatabase before reading a request body. A project query is organization-scoped before gateway invocation. Tests mock the database boundary and upstream fetch; they prove local ordering/scoping, not live Supabase tenant isolation. The disposable PostgreSQL tests cover the reviewed database policies separately.

Actual received bytes are counted independently of Content-Length in a fixed 4,400,000-byte allocation; per-file cap 4 MiB. Empty/tiny chunks cannot grow a chunk-list. Read deadline 10s and cancellation are bounded. Parsing follows bounded buffering: this is not constant-memory streaming multipart. Gateway token and URL are mandatory. Fetch combines client cancellation and a 45s timeout. Raw upstream bodies are cancelled; callers receive stable errors and diagnostic logs contain only constant/status information.

The published [Vercel Function request-body limit](https://vercel.com/docs/functions/limitations#request-body-size) is 4.5 MB (checked 2026-11-20). The 4.4 MB aggregate cap leaves multipart headroom; previous 25 MiB application acceptance was inconsistent with that ingress limit. Larger CAD intake requires separately reviewed storage/upload architecture. Production service placement and effective ingress configuration are unverified.

Baseline finite-fixture run: 5 failures among 9 tests. Final OS suite: 286 pass, including 11 route boundary scenarios. Missing/invalid bearer, invalid membership, cross-tenant project, missing gateway config, malformed multipart, deceptive/missing lengths, declared/actual oversized request, per-file cap, pending-read cancellation, valid synthetic upload and secret/path marker redaction are covered. Python tests cover missing/invalid service token before receive/conversion, valid/malformed multipart, converter failure, budgets and valid DXF.

Evidence: cad-baseline-regression.log; BASOUL-OS-final-test.log; python-final-regression.log. No live gateway call or real customer CAD input. Production gateway token provisioning/rollout needs separately approved review. P4 nested geometry/schema and scene revision redesign are unchanged. DWG conversion fidelity with an actual external converter is NOT TESTED; the synthetic DXF golden LINE path and existing CAD fixtures pass.
