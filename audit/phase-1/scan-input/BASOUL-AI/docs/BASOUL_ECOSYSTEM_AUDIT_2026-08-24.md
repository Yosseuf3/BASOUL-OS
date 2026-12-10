# BASOUL Ecosystem Audit — 2026-08-24

This evidence-backed audit records current responsibility and the simplest defensible target architecture. It does not authorize repository deletion, archival, Production database mutation, or package-identity changes.

## Repository classification

| Repository | Primary category | Criticality | Production dependency | Active runtime | Source of truth | Decision |
|---|---|---:|---:|---:|---:|---|
| `BASOUL-OS` | CANONICAL_PLATFORM | HIGH | YES | YES | YES | KEEP_SEPARATE |
| `BASOUL-AI` | CANONICAL_PRODUCT | HIGH | YES | YES | YES | KEEP_SEPARATE |
| `BASOUL-Accounting` | CANONICAL_PRODUCT | HIGH | YES | YES | YES | KEEP_SEPARATE |
| `BASOUL-Design-System` | SHARED_FOUNDATION | HIGH | YES | NO | YES | KEEP_SEPARATE |
| `yosseuf-hq` | GOVERNANCE | MEDIUM | NO | YES | YES | KEEP_SEPARATE |
| `YOSSEUF-Program-Management` | PROGRAM_MANAGEMENT | MEDIUM | NO | NO | YES | KEEP_SEPARATE |
| `YOSSEUF-R2-Research-Lab` | RESEARCH | LOW | NO | NO | YES | KEEP_SEPARATE / present as BASOUL Labs |
| `YOSSEUF-Platform` | SUPPORTING_TOOLING | LOW | NO | YES | NO | FREEZE pending overlap review with HQ |
| `YOSSEUF-OS-V1` | LEGACY_ARCHIVE | LOW | NO | NO | NO | Keep archived for history and rollback evidence |
| `yosseuf-ai-core` | LEGACY_ARCHIVE | LOW | NO | NO | NO | Keep archived for history and prior experiments |

## Canonical authority

| Area | Sole authority |
|---|---|
| Identity / Auth | BASOUL OS (`auth.users` integration) |
| Organizations | BASOUL OS (`organizations`) |
| Memberships and RBAC | BASOUL OS (`organization_memberships`) |
| Tenant lifecycle | BASOUL OS |
| General business data | BASOUL OS |
| Accounting records and compliance | BASOUL Accounting |
| AI sessions, conversations, memory, personality and multimodal evidence | BASOUL AI |
| AI runtime audit and governed-tool evidence | BASOUL AI |
| Visual mechanics and adapters | BASOUL Design System / canonical YVL |
| Symbol, wordmark and approved identity colors | BASOUL Brand Foundation in BASOUL OS |
| Governance, decisions and risk records | BASOUL HQ (`yosseuf-hq`) |
| Portfolio execution records | BASOUL PMO (`YOSSEUF-Program-Management`) |
| Experimental research | BASOUL Labs (`YOSSEUF-R2-Research-Lab`) |

## Material duplication findings

1. BASOUL AI legacy `r1_organizations` and `r1_organization_memberships` are HISTORICAL_ONLY. Runtime authorization correctly uses canonical `organization_memberships`; legacy migrations remain immutable compatibility evidence.
2. BASOUL Accounting still resolves tenant access through `app_users -> organization_users`, while the ecosystem authority is `auth.users -> organization_memberships -> organizations`. This is SHOULD_REMOVE_DUPLICATE, but convergence requires a separately designed and approved Production identity/membership remap. Current RLS and validated Accounting behavior must remain intact until then.
3. Product-specific Auth wrappers are LEGITIMATE_PRODUCT_DUPLICATION when they only adapt sessions to the canonical membership contract. Shared authorization policy must remain in BASOUL OS/database policy rather than a UI package.
4. BASOUL OS owns `@basoul/yvl-adapter`; BASOUL Design System owns canonical mechanics and existing `@yosseuf/*` compatibility packages. These are complementary boundaries, not competing authorities.
5. BASOUL AI contained stale operational and knowledge fixtures naming pre-canonical repositories. They were safe to synchronize because they are read-only metadata, not historical audit documents.
6. HQ and Platform both render ecosystem intelligence. HQ remains authoritative; Platform is a read-only presentation surface. This is a MERGE_CANDIDATE only if the portal has no unique audience or deployment need.

## Merge study

- OS / AI / Accounting: KEEP_SEPARATE. They share identity and database infrastructure but have distinct data ownership, threat surfaces, deployment targets, failure blast radii, and release cadences.
- Design System / products: KEEP_SEPARATE. Consumers need a shared mechanics contract without coupling product deployments.
- HQ / PMO: KEEP_SEPARATE. Governance decisions and execution tracking have different authority and review cadence.
- HQ / Platform: FREEZE Platform and evaluate MERGE into HQ presentation. Move only read-only portal views; governance records stay in HQ. Do not merge while any external operational reference or unique deployment audience remains unverified.
- AI / archived AI Core: KEEP archived; do not merge starter-era code into Production AI.
- OS / archived OS V1: KEEP archived; do not merge old runtime code into canonical OS.
- R2 / AI: KEEP_SEPARATE. Research isolation is a security and reliability boundary; promotion must pass its formal gate.

## Target architecture

```text
basoul.net
├── ai.basoul.net
│   └── BASOUL-AI
│       ├── consumes BASOUL OS identity and active membership authority
│       └── owns AI-domain data only
├── os.basoul.net
│   └── BASOUL-OS
│       ├── owns identity, organizations, memberships, RBAC and tenant lifecycle
│       └── hosts BASOUL Brand Foundation and @basoul/yvl-adapter
├── accounting.basoul.net
│   └── BASOUL-Accounting
│       └── owns accounting and compliance data
├── shared foundation
│   └── BASOUL-Design-System
│       └── canonical YVL mechanics and compatibility packages
├── governance
│   └── yosseuf-hq (presented as BASOUL HQ)
├── program management
│   └── YOSSEUF-Program-Management (presented as BASOUL PMO)
├── research
│   └── YOSSEUF-R2-Research-Lab (presented as BASOUL Labs)
└── history / rollback evidence
    ├── YOSSEUF-OS-V1 (archived)
    └── yosseuf-ai-core (archived)
```

## Package strategy

Keep existing `@yosseuf/*` identifiers as compatibility packages. Do not publish `@basoul/*` replacements merely for naming consistency. Introduce dual exports only after every consumer is inventoried; migrate internal consumers first, then external consumers, deprecate old identifiers for at least one supported release cycle, and retain CI coverage for both paths. `@basoul/yvl-adapter` remains the product-integration boundary and must not absorb brand identity into canonical YVL mechanics.

## Proposals requiring owner approval

- Archive or retire `YOSSEUF-Platform` only after its unique audience, links, and deployment are proven unnecessary.
- Any Accounting migration from `organization_users` to canonical `organization_memberships`, because it changes Production authorization data and RLS relationships.
- Deletion of historical Vercel projects or archived repositories.

No destructive action is authorized by this document.
