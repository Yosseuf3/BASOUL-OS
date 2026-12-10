# BASOUL First Real Product

## Product

- Product: BASOUL AI
- Canonical repository: `Yosseuf3/BASOUL-AI`
- Production: <https://ai.basoul.net>
- Stable version: v1.0.1
- Vercel project: `basoul-ai`
- Verified Production SHA: `af0d98a894d34f53bfa481e534cf3c588ed3222c`
- Copyright holder: ELSHENAWY RADWAN

## Supported capabilities

- Organization-scoped Chat with a real OpenAI provider
- Durable, user-controlled Memory
- Explicit image, document, and selected-screen Vision
- Preview-first governed Actions
- Personality presentation preferences
- English and Arabic product navigation
- RTL layout for Arabic
- Multi-tenant organization context

## Security boundary

BASOUL OS is the only authority for identity, organizations, memberships, roles, and tenant lifecycle. BASOUL AI requires an authenticated `auth.users` identity, an explicit requested `organization_id`, and an exact active row in `organization_memberships`. Missing, inactive, or mismatched context is denied. There is no implicit first-membership selection.

AI sessions, messages, memory, personality, multimodal evidence, runtime state, audit evidence, and governed-tool evidence remain BASOUL AI data. User-private records are scoped by both `organization_id` and `user_id`; RLS-backed live A/B tests verify cross-tenant reads and writes are denied.

Legacy `r1_organizations` and `r1_organization_memberships` are compatibility and migration history only. They cannot authorize runtime access and are not removed without a separately approved Production migration.

## Privacy and control

- Memory is visible, excludable, and deletable by its owner.
- Microphone, files, and screen capture start only through a visible user action.
- Temporary media is not retained by default.
- External writes remain behind preview, approval, verification, audit, and rollback boundaries.
- Provider keys stay server-side and are never exposed through public environment variables.

## Verified Production state

The Production domain, TLS, OpenAI connectivity, durable memory, authenticated Tenant A/B behavior, RBAC, and tenant isolation were verified against the SHA above. Disposable test sessions and messages were removed after verification, with zero test-session residue. Runtime health is available at <https://ai.basoul.net/api/health>.

## Known limitations

- Some advanced Vision and governed-action explanatory copy is English-first even when the Arabic shell and RTL layout are active.
- Actions are intentionally preview-first; write-capable operational plugins are not enabled.
- v1.0.1 records the canonical domain, real-provider verification, ecosystem authority, and synchronized active knowledge metadata without moving the historical v1.0.0 tag.
