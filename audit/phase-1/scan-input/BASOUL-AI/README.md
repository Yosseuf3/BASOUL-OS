# BASOUL AI

BASOUL AI is the governed AI product in the BASOUL ecosystem. It provides organization-scoped chat, durable user memory, personality preferences, explicit vision inputs, and preview-first governed actions in English and Arabic.

- Production: <https://ai.basoul.net>
- Canonical repository: `Yosseuf3/BASOUL-AI`
- Internal runtime lineage: R1
- Copyright: ELSHENAWY RADWAN

## Authority boundary

BASOUL OS is authoritative for authenticated identity, organizations, active memberships, roles, and tenant lifecycle. BASOUL AI requires an authenticated user and an explicit organization identifier on every private request. It never selects the first membership implicitly and never treats legacy `r1_organizations` or `r1_organization_memberships` as runtime authority.

BASOUL AI owns only AI-domain records: sessions, messages, memory, personality, multimodal evidence, runtime state, AI audit evidence, and governed-tool evidence. User-private records are scoped by both canonical organization and authenticated user.

## Development

Requires Node.js 22.13 or newer.

```bash
npm ci
npm run check
npm run audit:production
```

CI uses the deterministic mock provider and does not require credentials. Live provider credentials and Supabase configuration belong only in ignored local environment files or the deployment platform; never commit or log them.

## Production boundaries

- OpenAI is the primary Production provider; mock is the explicit safe fallback.
- Visual, microphone, and screen inputs require a visible user action.
- Durable memory is inspectable and deletable by its owner.
- External actions remain preview-first and require explicit approval.
- Biometrics, hidden capture, voice cloning, autonomous writes, and silent tenant selection are out of scope.

See [BASOUL first real product](docs/BASOUL_FIRST_REAL_PRODUCT.md), [canonical tenant context](docs/CANONICAL_TENANT_CONTEXT.md), [security](docs/SECURITY.md), and [deployment](docs/DEPLOYMENT.md).
