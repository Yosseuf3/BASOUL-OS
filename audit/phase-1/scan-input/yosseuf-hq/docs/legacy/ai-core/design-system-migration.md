# YOSSEUF AI Core Design System Migration

Historical extraction from `Yosseuf3/yosseuf-ai-core`.
Source blob: `31e1e36808c15148c5486b518272b74946c62cfc`.
This file is evidence only and is not current BASOUL brand authority.

## Status at source

Migration wave 1 was active on `design-system/migration-v1`.

## Foundation source at source time

- Repository: `Yosseuf3/yosseuf-design-system`
- Release: `v1.0.0`
- Canonical tokens: `packages/tokens/src/tokens.json`

## Implemented in wave 1

- Added a local semantic adapter in `app/brand.css`.
- Replaced the legacy violet-led identity layer with the approved restrained obsidian, ivory, and purposeful-gold language.
- Added Foundation aliases for color, radius, shadow, and motion.
- Added semantic roles for canvas, raised surfaces, text, borders, accents, and status colors.
- Added visible `:focus-visible` behavior.
- Added reduced-motion support.
- Added RTL-safe logical properties for key navigation behavior.
- Preserved temporary legacy aliases to keep the migration reversible while remaining screens are converted.

## Remaining work recorded at source time

- Remove raw product-facing colors from `app/globals.css` section by section.
- Convert component-specific states to semantic roles.
- Add automated validation against new raw color declarations.
- Run build, lint, tests, and responsive review.
- Remove temporary legacy aliases after the final consumer has migrated.

## Historical decision record

The Foundation release remained the source of truth. Product code could introduce local semantic roles, but it must not redefine the canonical palette or use raw palette values directly in components.
