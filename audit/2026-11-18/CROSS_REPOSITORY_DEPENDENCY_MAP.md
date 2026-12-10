# Cross-repository authorities and contracts

Status: PARTIAL. Declared edges come from canonical HQ manifest plus inspected source imports/headers/RPC references. They are not all installed package dependencies or proven live network edges.

| Domain | Authority | Consumers | Contract |
| --- | --- | --- | --- |
| Identity and organizations | BASOUL-OS | AI and Accounting | Active organization membership plus auth.uid; no independent role authority |
| AI conversations, memory and sessions | BASOUL-AI | OS integration and direct AI UI | Bearer plus x-basoul-organization-id; resource user and tenant scope |
| Accounting journal and financial records | BASOUL-Accounting | Accounting web/mobile; OS finance integration | Canonical membership adapter; capability-gated authenticated RPCs |
| Brand artwork and BASOUL semantics | BASOUL OS brand foundation | All BASOUL surfaces | Approved artwork exact; Navy/Electric Blue/Cyan/Violet authority |
| Mechanics/accessibility/RTL | BASOUL-Design-System | OS, AI and HQ | Legacy @yosseuf compatibility names; not brand color authority |
| Registry, ADRs, risks, PMO | yosseuf-hq | All current repositories | manifest/ecosystem.json and governance source |
| Experiments/benchmarks | R2 Research Lab | Research reviewers only | No production identity or financial authority |

## Declared repository edges

- Yosseuf3/BASOUL-OS → design-system; authority: canonical BASOUL OS product, authenticated identity, organizations, memberships, roles and tenant lifecycle.
- Yosseuf3/BASOUL-AI → basoul-os; authority: AI sessions, messages, memory, personality, multimodal evidence, runtime state and governed-tool evidence.
- Yosseuf3/BASOUL-Accounting → basoul-os; authority: ledger-grade accounting, financial posting and accounting-domain records.
- Yosseuf3/BASOUL-Design-System → (no declared repository dependency); authority: mechanics, accessibility, RTL, semantic roles, platform adapters and non-brand components.
- Yosseuf3/yosseuf-hq → design-system; authority: single ecosystem source of truth for registry, roadmap, risks, ADRs, releases, governance and PMO execution records.
- Yosseuf3/YOSSEUF-R2-Research-Lab → (no declared repository dependency); authority: isolated experiments, benchmarks and research evidence only.

Every authority is pinned in REPOSITORY_INVENTORY.json. Current HEAD aliases are not used in finding reproduction. Archives are not active authority sources; see archived-summary.json. Package identifiers such as yosseuf-r1 and @yosseuf/* remain compatibility identifiers and are not automatically branding defects.

## Confirmed cross-boundary defects

CONTRACT-AI-001: OS proxy forwards bearer/content-type/accept, but omits x-basoul-organization-id. AI requireCanonicalTenantRequest requires that header. A local synthetic caller that supplies the header receives canonical_organization_required after the proxy drops it. The OS regex contract test currently asserts organization-id text must be absent, so green tests encode incompatible assumptions.

AI-ENV-001: canonical identity authority URL/key use independent nullish fallbacks to R1 values. Legacy-only and mixed pairs reproduce without network. HQ registry explicitly states legacy R1 is not a production dependency; fallback configuration conflicts with that declared boundary unless bounded compatibility is documented. Production environment values were not read.

ACC-SCHEMA-001/ACC-REPRO-001: Accounting depends on unversioned production SQL foundations and latest web dependency resolution. Its mobile lockfile does not fix the web or database contract. Core drift and balance invariants cannot be certified until a baseline is present.

## Design consistency and duplicated authority

BASOUL-Design-System/BASOUL_VISUAL_BOUNDARY.md explicitly separates immutable brand artwork/colors from spacing/radii/motion/a11y/RTL mechanics and allows legacy gold compatibility during migration. OS design-system/yvl/tokens/colors.json, generated yvl-tokens and BASOUL adapters supply product colors. AI/HQ product CSS and Accounting local CSS are additional consumer implementations. Palette differences alone are not a confirmed identity violation. DESIGN-AUTHORITY-001 tracks undocumented consumer parity risk.

OS validate:yvl, validate:yvl-product, foundation and a11y source checks passed; Design System build/check/typecheck/unit passed; HQ validate includes design-system/governance checks. These are source/mechanics checks, not complete screenshot or assistive-technology verification across products. Approved BASOUL icons, product lockups, names, application IDs and other assets were preserved. No brand asset was generated or altered.

## Follow-up contract acceptance

Use shared header/schema fixtures to test OS→AI tenant context, invalid token, wrong tenant and forged user; canonical identity→Accounting capability mapping; invoice/payment/reversal RPC signatures and return types; CAD schema gateway→OS→scene conversion; scene revision conflicts; token adapter parity with immutable artwork. All acceptance tests in SECURITY_FINDINGS.csv require evidence at exact commits.

<!-- FINAL-AUDIT-OBSERVATIONS -->
## Additional configuration split

AI-ENV-002 reproduces canonical-only identity/storage configuration selecting MockMemoryProvider in packages/memory/server.ts, because that resolver reads only R1/SUPABASE variables. This is separate from tenant-context fallback. Aligning resolvers requires a shared validated configuration contract, and is not an instruction to copy production credentials into code.
