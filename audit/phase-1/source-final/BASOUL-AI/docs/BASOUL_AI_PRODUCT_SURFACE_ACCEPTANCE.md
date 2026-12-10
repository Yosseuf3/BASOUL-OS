# BASOUL AI Product Surface Acceptance

This checklist is the mandatory acceptance gate for the customer-facing BASOUL AI surface.

## Identity
- Customer-visible identity is BASOUL AI.
- R1 is limited to internal/version metadata.
- No YOSSEUF, RA ONE, or Digital Human legacy branding appears in primary customer navigation or primary product copy.

## Navigation
Primary navigation is limited to customer tasks:
- Home
- Chat
- Live
- Vision
- Memory
- Actions

Secondary navigation:
- Personality
- Knowledge
- Settings

Developer/operations diagnostics are not first-class customer navigation.

## Tenant context
- Organization context is explicit.
- No implicit first-membership selection.
- Active membership is required.
- Cross-tenant reads and writes are denied.

## Design
- BASOUL Brand Foundation remains the identity authority.
- Canonical YVL remains mechanics-only.
- BASOUL semantic adapter is the integration boundary.
- No independent permanent token/brand system is introduced in BASOUL AI.

## Language
- English and Arabic are supported.
- RTL parity is verified.
- User content keeps automatic direction where appropriate.

## Safety and consent
- Voice/screen/vision capture is explicit and stoppable.
- Memory is transparent and user-controlled.
- External writes remain governed and separately authorized.

## Release
Before `ai.basoul.net`:
- npm run check PASS
- npm run audit:production PASS
- authenticated Production session PASS
- two independent tenant sessions PASS
- AI memory/session isolation PASS
- governed actions authorization PASS
- Vercel Production READY on exact main SHA
