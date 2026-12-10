# BASOUL AI Foundation Audit

Date: 2026-08-23

## Decision

`YOSSEUF-R1` is a strong candidate to become the execution engine behind BASOUL AI, but it should **not** be renamed directly to `BASOUL-AI` yet.

The current repository already implements a mature intelligent interaction runtime: text, voice, image/document/screen evidence, memory/personality, governed tools, synthetic presence, meeting/presentation modes, and provider-neutral streaming. The current production boundary is explicit and conservative: no hidden capture, autonomous writes, biometrics, voice cloning, computer control, or autonomous meeting participation.

## Current product fit

### Keep as BASOUL AI engine capabilities

- unified multimodal session runtime
- provider-neutral STT/TTS
- explicit push-to-talk / consent-led hands-free mode
- interruption and turn control
- selected visual evidence and context fusion
- documents and screen evidence
- memory and personality runtime
- governed tool execution
- citations / evidence grounding
- synthetic presence / digital human presentation layer
- meeting and presentation modes
- performance, privacy, recovery, CI and production gates

### Do not make product authority

R1 must not become a second source of truth for:

- organizations
- memberships
- user ownership
- tenant lifecycle
- business authorization
- BASOUL OS data contracts
- BASOUL Accounting data contracts

BASOUL OS remains the canonical organization/identity/tenant authority.

## Critical architecture gap

The existing Supabase consolidation introduced separate:

- `r1_organizations`
- `r1_organization_memberships`

and derives R1 organization context from those tables.

That decision was valid when the target platform had no organization/membership model, but the ecosystem has since established BASOUL OS as the canonical multi-tenant authority with validated Owner onboarding, memberships, RBAC and tenant isolation.

Therefore the current R1 membership layer is now a duplicated authority and should be treated as a compatibility layer, not the future BASOUL AI tenant model.

## Required future architecture

Target authority chain:

```text
BASOUL OS identity + organization contract
        ↓
BASOUL AI tenant-context adapter
        ↓
R1 intelligent runtime
        ↓
AI memory / multimodal session / governed tools
```

Rules:

1. BASOUL AI consumes the canonical OS identity and organization context.
2. R1-specific tables may continue to own AI-domain data such as memory, session evidence and audit records.
3. R1-specific AI data rows remain scoped by canonical `organization_id` + canonical user identity.
4. No second organization or membership lifecycle may be created by BASOUL AI.
5. Browser clients must never mutate memberships directly.
6. Cross-tenant isolation must be proven live before BASOUL AI production promotion.

## Naming recommendation

Recommended structure:

- Product / public identity: `BASOUL AI`
- Runtime engine identity: `R1` may remain an internal engine codename/version lineage
- Repository rename: defer until tenant-authority migration is proven

Preferred end state after migration:

- repository: `Yosseuf3/BASOUL-AI`
- internal runtime module/version lineage: `R1`
- public domain: `ai.basoul.net`

Do not rename the repository before the tenant-authority migration and quality gate pass.

## Brand boundary

BASOUL Brand Foundation remains the visual authority.

R1 may consume BASOUL identity but must not recreate brand assets or become a second brand source of truth.

YVL mechanics remain separate and are consumed through the approved BASOUL integration boundary.

## Data ownership

### BASOUL OS owns

- authentication identity contract
- organizations
- organization memberships
- roles / RBAC contract
- tenant lifecycle
- canonical user / organization relationships

### BASOUL AI / R1 owns

- AI session state
- memory and personality records
- selected multimodal evidence
- AI audit events
- synthetic-presence preferences
- provider-neutral runtime state
- AI-specific tool execution evidence

### BASOUL Accounting owns

- accounting/business records within the canonical organization context

BASOUL AI may access OS or Accounting data only through governed contracts/tools and authorization; it must not copy their authoritative business tables into AI-owned stores.

## Migration gate before repository rename

Required sequence:

1. Inventory all R1 uses of `r1_organizations` and `r1_organization_memberships`.
2. Map R1 auth users to the canonical BASOUL OS user/organization contract.
3. Design a compatibility adapter that reads canonical organization context without breaking existing R1 data.
4. Keep historical R1 migrations immutable.
5. Add new forward-only migrations/adapters only if required.
6. Prove same-tenant access and deny cross-tenant reads/writes.
7. Prove memory/personality/session data remain correctly scoped.
8. Run `npm run check` and `npm run audit:production`.
9. Validate Vercel/Supabase production wiring.
10. Only then approve `YOSSEUF-R1` → `BASOUL-AI`.

## Current classification

- R1 runtime maturity: **HIGH**
- BASOUL AI product fit: **HIGH**
- Direct repository rename readiness: **BLOCKED**
- Blocker: duplicated R1 organization/membership authority
- Recommended action: canonical tenant-context migration first

## Explicit non-goals for this phase

Do not:

- rename the repository
- create a second BASOUL AI repository
- delete R1 migrations
- drop R1 tables
- change Production RLS without reviewed migration evidence
- modify BASOUL OS tenant data
- modify Accounting data
- enable autonomous writes/computer control
- introduce hidden capture, biometrics or voice cloning

## Approval gate

After tenant-context migration, live isolation validation, and production quality gates pass, request explicit approval for:

`Yosseuf3/YOSSEUF-R1` → `Yosseuf3/BASOUL-AI`

and subsequent binding of:

`https://ai.basoul.net`
