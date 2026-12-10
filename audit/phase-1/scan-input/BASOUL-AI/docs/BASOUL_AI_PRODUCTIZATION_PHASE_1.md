# BASOUL AI Productization Phase 1

## Decision

BASOUL AI is now the canonical product identity. R1 remains the internal runtime/version lineage, not the customer-facing product name.

The current `R1Workspace` is technically capable but is still an engineering/demo surface. It exposes internal runtime terminology, developer diagnostics, legacy YOSSEUF references, and product sections that should not all be first-class customer navigation.

Therefore `ai.basoul.net` must not be attached to the current surface unchanged.

## Product boundary

### Customer-facing BASOUL AI surfaces

- Home / AI workspace
- Conversation
- Live multimodal interaction
- Vision
- Memory
- Personality
- Governed actions / Agency, presented in user language rather than internal runtime language
- Connected BASOUL context where authorized by BASOUL OS tenant membership
- Settings / privacy / consent

### Internal or advanced surfaces

These remain available only as internal/advanced diagnostics unless explicitly promoted later:

- Developer
- raw provider state
- runtime module health
- package/module names such as `@r1/*`
- implementation codenames such as RA One
- release/runtime labels such as R1 Production Digital Human
- internal ecosystem source registry details

### Not owned by BASOUL AI

BASOUL OS remains canonical for:

- identity
- organizations
- memberships
- roles / RBAC
- tenant lifecycle
- general business-system records

BASOUL AI owns only AI-domain behavior and data:

- sessions
- conversation orchestration
- memory and personality
- multimodal evidence
- AI runtime state
- AI audit evidence
- governed tool evidence

## Required productization changes before `ai.basoul.net`

1. Replace customer-visible `R1`, `YOSSEUF`, `RA ONE`, and `Digital Human` identity labels with BASOUL AI product language. Keep R1 only in version/diagnostic metadata where useful.
2. Replace the current all-in-one engineering sidebar with a product navigation hierarchy.
3. Remove legacy YOSSEUF source names from normal customer-facing surfaces.
4. Move Developer and raw diagnostics behind an explicit advanced/developer boundary.
5. Preserve explicit organization context. BASOUL AI must never silently choose the first membership.
6. Preserve preview-only/governed external writes until a separately approved execution policy exists.
7. Preserve explicit capture/consent for vision, screen, voice, meeting and multimodal features.
8. Consume BASOUL Design System through the BASOUL/YVL integration boundary instead of maintaining an independent visual source of truth.
9. Preserve the approved BASOUL Brand Foundation exactly. Do not move identity values into canonical YVL mechanics.
10. Validate English/Arabic and RTL parity before public domain cutover.

## Current surface findings

The current home page already identifies the product as BASOUL AI, but `R1Workspace` still contains legacy customer-visible strings and engineering concepts, including:

- `YOSSEUF`
- `YOSSEUF HQ`
- `YOSSEUF OS`
- `YOSSEUF R1`
- `RA ONE`
- `DIGITAL HUMAN`
- `R1 Production`
- `Think with R1`
- `Message R1`
- raw `@r1/*` module diagnostics

These are compatibility/history identifiers, not the intended commercial surface.

## Recommended information architecture

Primary:

- Home
- Chat
- Live
- Vision
- Memory
- Actions

Secondary:

- Personality
- Knowledge
- Settings

Advanced/internal:

- Operations
- Developer
- runtime diagnostics

## Design-system rule

BASOUL Brand Foundation = identity authority.

Canonical YVL = visual mechanics.

BASOUL semantic adapter = product integration boundary.

BASOUL AI must consume these authorities. It must not create a second token/identity system.

The existing `app/basoul-brand.css` is treated as a transitional product override until parity with the canonical BASOUL Design System adapter is proven.

## Release gate for `ai.basoul.net`

The domain may be attached only after all of the following pass:

- product-facing naming cleanup
- design-system parity
- responsive web validation
- English/Arabic + RTL validation
- authenticated session on BASOUL AI production surface
- explicit organization context
- independent tenant A/B isolation
- memory/session tenant isolation
- governed action authorization checks
- `npm run check`
- `npm run audit:production`
- Vercel Production READY on the exact approved main SHA

## Domain decision

`ai.basoul.net` remains reserved but unattached during Phase 1.

The current Vercel project `yosseuf-r1` and project ID remain unchanged until product-surface validation is complete. Renaming the Vercel project is cosmetic and must not precede successful production parity.

## Phase 2 implementation order

1. Customer-facing naming and information architecture cleanup.
2. Design System/YVL adapter integration and visual parity.
3. Arabic/RTL product parity.
4. Authenticated tenant-context UX.
5. Live two-tenant isolation validation for AI sessions/memory.
6. Final production quality/security gate.
7. Rename Vercel project only if operationally safe.
8. Attach `ai.basoul.net`.
9. Re-run full live regression after domain cutover.

## Non-goals

This phase does not:

- change Production data
- modify RLS
- modify Auth
- modify DNS
- attach `ai.basoul.net`
- drop legacy `r1_*` compatibility tables
- rename immutable external identifiers
- redesign BASOUL Brand Foundation
- duplicate BASOUL OS tenant logic
