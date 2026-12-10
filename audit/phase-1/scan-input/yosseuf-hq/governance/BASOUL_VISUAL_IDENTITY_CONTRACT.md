# BASOUL Visual Identity Contract

Status: canonical ecosystem presentation contract.

## Identity authority

The approved BASOUL Brand Foundation in `Yosseuf3/YOSSEUF--OS/brand/basoul/**` is the single source of truth for BASOUL visual identity.

Approved BASOUL assets must be consumed exactly. They must not be regenerated, redrawn, approximated, recolored, substituted with icons, reconstructed with CSS, or represented by fake text geometry.

Canonical approved asset references currently used by ecosystem adapters are pinned to immutable source commit `3122092e9bc18acd696911aeb54eee7a3dcc26e2`:

- Symbol: `brand/basoul/assets/symbol/BASOUL_Symbol_Master.png`
- Wordmark: `brand/basoul/assets/wordmark/BASOUL_Wordmark_Master.png`

## Canonical identity palette

- Navy: `#0B1020`
- Navy 2: `#11182A`
- Surface: `#1B2230`
- Electric Blue: `#2563EB`
- Cyan / Sky: `#38B2F6`
- Violet: `#8B5CF6`
- Light: `#E5E7EB`
- White: `#FFFFFF`
- Muted: `#94A3B8`

Status colors remain semantic and must not become competing brand identities.

## Product presentation

| Authority / surface | Canonical presentation |
|---|---|
| Technology masterbrand | BASOUL |
| Primary operating product | BASOUL OS |
| Intelligent interaction family | BASOUL AI |
| R1 runtime | BASOUL AI · R1 |
| Research family | BASOUL LABS |
| R2 laboratory | BASOUL LABS · R2 |
| Governance authority | BASOUL HQ |
| Engineering intelligence portal | BASOUL Platform |
| Program execution authority | BASOUL PMO |
| Founder / personal identity | YOSSEUF RADWAN |
| Legal copyright holder | ELSHENAWY RADWAN |

`YOSSEUF RADWAN` remains a founder/personal identity and may appear where founder attribution is intentionally required. It must not replace BASOUL as the technology/product visual identity.

## YVL boundary

YVL governs mechanics, not identity:

- spacing
- radii
- motion
- accessibility
- RTL
- interaction geometry
- semantic role mechanics
- platform adaptation

The required dependency chain is:

```text
YVL canonical mechanics
+ BASOUL Brand Foundation
→ BASOUL semantic adapter
→ Web / React Native primitives
→ BASOUL products
```

Legacy YOSSEUF gold-based values may remain only where required for compatibility or historical evidence. They must not override BASOUL product surfaces.

## Technical identifiers

Legacy repository names, package namespaces, mobile bundle/package identifiers, EAS identifiers, domains, database identifiers, and external-service identifiers are not visual identity and must not be renamed through a visual-unification task. Each requires a separate approved migration if ever changed.

## Research distinction

BASOUL LABS / R2 uses Violet as a stronger research-state emphasis while remaining inside the same BASOUL palette. Research status must remain visibly distinct from production and must never imply promotion.

## Enforcement for new projects

Every new first-party BASOUL project must:

1. reference this contract;
2. consume approved BASOUL identity assets rather than recreating them;
3. use a semantic adapter between identity values and YVL mechanics;
4. support RTL, accessibility, reduced motion, and responsive behavior through canonical mechanics;
5. preserve third-party attribution and licensing;
6. use `ELSHENAWY RADWAN` for first-party copyright notices unless a later legal agreement explicitly changes the owner.
