# BASOUL / YVL Mechanics Foundation

This repository provides reusable design mechanics for the BASOUL ecosystem. It is **not** the authority for BASOUL identity, logos, wordmarks, or brand color decisions.

Identity authority lives in the approved **BASOUL Brand Foundation**. Canonical YVL mechanics remain responsible for spacing, radii, interaction geometry, motion, accessibility, RTL behavior, semantic role structure, platform adapters, and non-brand component behavior.

Legacy `@yosseuf/*` package names remain preserved as technical identifiers until a separately approved migration proves all consumers can move safely. They do not imply visual-brand authority.

## Principles

- **Mechanics before branding:** spacing, hierarchy, geometry, motion, RTL, accessibility, and component contracts are reusable; product identity is supplied by a BASOUL semantic adapter.
- **Arabic first, globally fluent:** logical CSS properties, RTL-safe components, and typography support Arabic and Latin together.
- **Semantic by default:** product code consumes roles such as `surface.canvas` and `text.primary`, never hard-coded legacy brand colors.
- **Accessible and calm:** WCAG 2.2 AA targets, visible focus, reduced-motion support, and no color-only meaning.
- **One mechanics source, many platforms:** generated mechanical artifacts originate from the canonical token sources until extraction into protected YVL is complete.

## BASOUL boundary

Do not use this repository to recreate or approximate BASOUL Symbol, Wordmark, product lockups, or identity colors. Approved BASOUL assets must be consumed from the canonical Brand Foundation without modification.

Legacy gold-led palette values may remain temporarily for backwards compatibility, but they are **not** authoritative for BASOUL product surfaces and must not override the BASOUL semantic adapter.

## Quick start

```bash
npm run quality
```

Existing technical imports remain valid during transition:

```css
@import "@yosseuf/css";
```

```ts
import { tokens, darkTheme } from "@yosseuf/tokens";
```

```tsx
import { Button, Card, Input } from "@yosseuf/components";
import "@yosseuf/components/styles.css";
```

```ts
import { nativeDarkTheme } from "@yosseuf/themes/native";
```

See `BASOUL_VISUAL_BOUNDARY.md` for the authority split and `docs/migration` for legacy aliases.
