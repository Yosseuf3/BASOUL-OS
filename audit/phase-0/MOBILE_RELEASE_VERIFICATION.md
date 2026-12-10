# Mobile release verification

Authenticated EAS build metadata is accessible; authenticated store console evidence remains BLOCKED. Only build:list was invoked; no build, submit, credentials update or release modification occurred. CLI version eas-cli/27.10.0 win32-x64 node-v24.18.0. Metadata-only fixtures take the committed EAS project ID and identity fields, omit runtime plugins, and do not change the real product config.

| Repository/query | Read status | Records | Committed identifier/version | Latest relevant record |
| --- | --- | --- | --- | --- |
| BASOUL-OS/all | COMPLETED | 10 | com.yosseufradwan.os / 4.0.0 Android 34 | cb8741e6-f369-4436-a684-9c0406b43675 FINISHED 4.0.0/34 |
| BASOUL-OS/ios | COMPLETED | 4 | com.yosseufradwan.os / 4.0.0 Android 34 | 7f4fdbfc-e7d4-4d8e-a8c4-c667a335ba9b ERRORED undefined/undefined |
| BASOUL-Accounting/all | COMPLETED | 10 | net.basoul.accounting / 0.2.0 Android 2 | 2a781356-a8be-4ab3-a246-ab2064b7da2b FINISHED 0.2.0/2 |
| BASOUL-Accounting/ios | COMPLETED | 0 | net.basoul.accounting / 0.2.0 Android 2 | No records in dedicated query |

OS Android FINISHED STORE metadata correlates to main 9aaa8cc6e22be2dc6abc512dfb918099d457c615, version 4.0.0/build 34 and package com.yosseufradwan.os. Accounting FINISHED STORE metadata correlates to main 28820e1703613783f918b64dc4ce9015637ab7e8, 0.2.0/build 2 and net.basoul.accounting. Distribution=STORE means a build target, not store review approval or rollout. OS iOS latest production attempt is ERRORED; successful older development-simulator records are not treated as a production IPA approval. Accounting iOS dedicated query returned zero builds, not proof that no store listing exists.

## Locally available artifact

Accounting artifact: E:/Codex/Artifacts/BASOUL-Accounting-Production.aab. SHA-256: b895c16ca528c95fbd279a5711832d964375b37022eccb79799ba80aaeac926a. Parsed AAB manifest: package net.basoul.accounting, version 0.1.0, versionCode 1. jarsigner reports jar verified, with self-signed/no timestamp/chain warnings; keytool reports public signer fingerprints in accounting-aab-certificate.txt. This is the artifact's upload signer, not an authenticated Play App Signing attestation.

The available AAB is **historical 0.1.0/build 1**, not canonical 0.2.0/build 2. Its filename must not be used as release lineage evidence. We did not rename/delete it or infer remote byte equality. Current EAS artifact URLs were observed as present but no remote binary hash/signing-chain match was established. OS current artifact signing and iOS provisioning/store status remain unverified.

Store access: provider/plugin discovery returned no suitable store integration. Browser inventory exposed no existing store-console tab; opening Play Console timed out and reset the browser kernel. No unrelated business/customer pages were inspected, and no authentication dialog or store mutation was automated. See store-access.json.

Outstanding evidence: authenticated Play/App Store release tracks, rollout/review states, app-signing and upload certificate fingerprints, current AAB/IPA byte hashes tied to exact EAS build IDs, provisioning/entitlements and current binary package/build. All are explicit P5 gates; no paid build or submission is needed merely to read existing records.

