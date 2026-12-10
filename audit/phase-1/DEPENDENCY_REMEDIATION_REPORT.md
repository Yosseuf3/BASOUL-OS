# Dependency remediation

Phase 1 source remediation only. Status: PARTIAL. No push, PR, deployment, production SQL, database wake, credential rotation, store submission, paid build or purchase. Findings are tied to exact baseline lines; resulting commit/file hashes and full patches provide final-source locations.

Node 22.23.5 with npm 10.9.9; official distribution checksum retained. Clean installs use npm ci --ignore-scripts --no-audit --no-fund, followed by explicit local quality gates. No audit --force, legacy-peer-deps, new vulnerability exceptions or incompatible transitive overrides. Native signed builds remain outside these checks.

Parent changes: Next/eslint-config-next 16.4.6; AI zod 4.6.7; existing AI/HQ sharp override 0.35.5; Expo 57.0.33 within SDK 57; OS mobile forge 1.4.3; Accounting reanimated 4.5.1/worklets 0.10.1 aligned with Expo bundled-native-module declarations; R2 Cloudflare plugin 1.70.1, Wrangler 4.165.0, Vite 8.3.8, React/React DOM/RSC 19.3.1. Design lock refreshed within declared ranges. Exact versions of every installed lock node: evidence/final-dependency-inventory.json.

| Scope | Full audit counts | Production audit counts | Evidence |
| --- | --- | --- | --- |
| BASOUL-OS/root | {"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0} | {"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0} | evidence/BASOUL-OS-root-followup-audit.log; evidence/BASOUL-OS-root-followup-audit-production.log |
| BASOUL-OS/mobile | {"info":0,"low":0,"moderate":3,"high":0,"critical":0,"total":3} | {"info":0,"low":0,"moderate":3,"high":0,"critical":0,"total":3} | evidence/BASOUL-OS-mobile-followup-audit.log; evidence/BASOUL-OS-mobile-followup-audit-production.log |
| BASOUL-Accounting/mobile | {"info":0,"low":0,"moderate":3,"high":3,"critical":0,"total":6} | {"info":0,"low":0,"moderate":3,"high":3,"critical":0,"total":6} | evidence/BASOUL-Accounting-mobile-followup-audit.log; evidence/BASOUL-Accounting-mobile-followup-audit-production.log |
| BASOUL-AI/root | {"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0} | {"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0} | evidence/BASOUL-AI-root-audit.log; evidence/BASOUL-AI-root-audit-production.log |
| BASOUL-Design-System/root | {"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0} | {"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0} | evidence/BASOUL-Design-System-root-audit.log; evidence/BASOUL-Design-System-root-audit-production.log |
| yosseuf-hq/root | {"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0} | {"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0} | evidence/yosseuf-hq-root-audit.log; evidence/yosseuf-hq-root-audit-production.log |
| YOSSEUF-R2-Research-Lab/root | {"info":0,"low":0,"moderate":2,"high":2,"critical":0,"total":4} | {"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0} | evidence/YOSSEUF-R2-Research-Lab-root-followup-audit.log; evidence/YOSSEUF-R2-Research-Lab-root-followup-audit-production.log |

Counts above include inherited parent effects. Independent remaining advisory records (deduplicated by package/URL within scope) are in evidence/remaining-advisories.json:

| Repository/scope | Package | Severity | Advisory | Affected range | Suggested parent |
| --- | --- | --- | --- | --- | --- |
| BASOUL-OS/mobile | minimatch | moderate | https://github.com/advisories/GHSA-g3hv-75wg-m249 | >=7.0.0 <11.0.1 | {"name":"expo","version":"52.0.49","isSemVerMajor":true} |
| BASOUL-Accounting/mobile | decode-uri-component | moderate | https://github.com/advisories/GHSA-vcc3-ghjq-m6fr | <=0.4.2 | {"name":"expo-router","version":"58.0.32","isSemVerMajor":true} |
| BASOUL-Accounting/mobile | decode-uri-component | high | https://github.com/advisories/GHSA-qr28-fpjm-wq7f | <=0.5.0 | {"name":"expo-router","version":"58.0.32","isSemVerMajor":true} |
| BASOUL-Accounting/mobile | minimatch | moderate | https://github.com/advisories/GHSA-g3hv-75wg-m249 | >=7.0.0 <11.0.1 | {"name":"expo","version":"52.0.49","isSemVerMajor":true} |
| YOSSEUF-R2-Research-Lab/root | image-size | high | https://github.com/advisories/GHSA-5p2g-fcmc-qvqq | >=1.2.0 <=2.0.2 | {"name":"vinext","version":"1.4.6","isSemVerMajor":true} |
| YOSSEUF-R2-Research-Lab/root | image-size | high | https://github.com/advisories/GHSA-w3rx-r6r6-pgpr | >=0.6.3 <=2.0.2 | {"name":"vinext","version":"1.4.6","isSemVerMajor":true} |
| YOSSEUF-R2-Research-Lab/root | satori | moderate | https://github.com/advisories/GHSA-wx4j-mvgx-mqwp | >=0.0.27 <0.33.5 | {"name":"vinext","version":"1.4.6","isSemVerMajor":true} |

Runtime, mobile/tooling and isolated research classifications from Phase 0 remain in each ledger production_exposure object. A mobile production audit includes developer Expo packages and is not proof of native runtime exploitability. R2 remains isolated research; its production-only audit omits dev-classified vinext tooling. No production reachability retest.

Before evidence: immutable Phase 0 traceability and original audit paths cited per finding. After evidence: named audits above, clean installation/quality logs, locked-node inventory and patches. Original 13 Python advisory records retained per Python finding in the ledger.

Lock reproducibility: final npm ci completed on all seven locked scopes; manifests/locks verified against committed hashes. OS mobile followup aggregate shows unchanged=false because it compares the pre-remediation lock with the explicitly refreshed lock, not before/after ci alone. Accounting root lacks a lock and a build/lint/typecheck script, so root clean install is BLOCKED and no new root lock was invented.

The R2 followup also reports unchanged=false across the explicit lock-refresh step; its subsequent clean ci succeeds and final lock hash matches the committed/scanned lock. This aggregate flag is not an npm ci mutation. R2 final build exits zero but warns that some routes cannot be statically classified by vinext; production routing behavior is not attested by the local build.
