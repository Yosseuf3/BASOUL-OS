# Android lower-severity assessment — November1,2026

Mandatory HIGH/CRITICAL gate: **PASS**. Dependency audit: **NOT CLEAN** —10 MODERATE,2 LOW. No exception, suppression, severity change, dependency change or signing change was made. This assessment does not authorize production release.

## Actual installed roots and functionality

| Package / version | Advisory / range | Impact and fixed version | Actual dependency consumers |
| --- | --- | --- | --- |
| glob13.0.6 | GHSA-3g3m-2fjr-6pw4; >=9.0.0 <=14.0.1 | Cancellation does not stop background filesystem traversal, causing availability/resource exhaustion with attacker-influenced patterns/trees. Fixed14.0.2 | expo57.0.31 -> @expo/cli57.0.32; @expo/config57.0.10, @expo/config-plugins57.0.11, @expo/fingerprint0.20.14, @expo/metro-config57.0.13 and inherited tooling parents |
| minimatch10.2.6 | GHSA-g3hv-75wg-m249; <11.0.1 | Attacker-controlled pattern amplification at optimizationLevel>=2 can exhaust CPU/memory. Fixed11.0.1 | glob13.0.6 -> minimatch10.2.6; also @expo/fingerprint0.20.14 directly |
| deepmerge4.3.1 | GHSA-gcqx-w48m-w2h4; >=4.2.0 <=4.3.1 | Prototype poisoning of returned objects on malicious merge source. No patched version listed in advisory | @expo/config57.0.10 -> deepmerge4.3.1; inherited local-build-cache exposure |

The10 MODERATE audit rows are glob, minimatch, expo, @expo/cli, @expo/config, @expo/config-plugins, @expo/fingerprint, @expo/inline-modules, @expo/metro-config and @expo/prebuild-config. Two LOW rows are deepmerge and @expo/local-build-cache-provider. Parent rows are not independent exploit mechanisms.

## Runtime versus toolchain evidence

Read-only npm ls established the actual tree. A current local Android Metro/Hermes export with source maps succeeded;677 mapped sources were inspected. glob/minimatch/deepmerge have no mapped modules; PrivacyLinks is present, confirming that the inspected map is for the current uncommitted compliance candidate. This export is not a new AAB/APK/EAS build, not a physical-device test and not the exact historical Build34 map. It supports classification of the identified paths as Expo development/configuration/build tooling, not a demonstrated Android runtime attack surface. It does not prove that all possible build/dependency execution paths are harmless.

Toolchain exposure remains real: crafted patterns or filesystem inputs can affect build/config tools, and malicious merge inputs can affect returned configuration objects. No production network route accepting attacker-controlled glob patterns into these Node packages was identified in the examined Mobile application. The advisory's generic network vector must not be automatically translated into a confirmed Android remote exploit. Likewise, no runtime path found does not mean the toolchain vulnerability is fixed.

## Supported remediation boundary

Registry checks returned Expo57 latest57.0.31, CLI57 latest57.0.32, glob13 latest13.0.6 and minimatch10 latest10.2.6. CLI/config/fingerprint consumers request glob^13.0.0; fingerprint requests minimatch^10.2.2. Published patched versions14.0.2/11.0.1 are outside those major ranges. npm suggests Expo58.0.22 for several inherited rows; a scanner suggestion is not a verified SDK57-compatible patch. No supported in-range parent remediation was identified at this check.

Do not force patched majors through broad overrides, claim a local code patch makes audit clean, upgrade to SDK58 without a separately scoped compatibility plan, or introduce an exception to hide these rows. Prefer an official SDK57 backport/parent update when available. A future major SDK change needs review, clean installation, strict audit, Doctor, TypeScript, runtime/device regression and a new validated binary with preserved package/signing.

## Release assessment

- Existing required script blocks HIGH/CRITICAL and invalid audit evidence; its exit0 is correct under that unchanged policy, not a severity downgrade.
- These MODERATE rows do not currently fail that mandatory gate and do not establish a vulnerable Android runtime path in the inspected graph.
- They remain residual CI/build availability/configuration risks. Build only reviewed source in the existing isolated CI/EAS environment; do not execute untrusted projects/configuration with signing credentials. Process/runner limits should not rely solely on the vulnerable AbortSignal cancellation behavior.
- No lower-severity risk acceptance or permanent exemption is asserted. Keep the inventory visible at final release approval. Production remains HOLD independently for privacy/deletion, Data Safety, listing assets and closed-testing eligibility.

Sources:
- https://github.com/advisories/GHSA-3g3m-2fjr-6pw4
- https://github.com/advisories/GHSA-g3hv-75wg-m249
- https://github.com/advisories/GHSA-gcqx-w48m-w2h4
- Actual Mobile package-lock, npm ls and npm registry metadata; private audit JSON and source-map receipt retained outside Git.
