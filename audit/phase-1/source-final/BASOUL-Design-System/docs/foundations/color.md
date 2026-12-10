# Color

YOSSEUF uses warm gold as a focused brand signal within a neutral architectural environment. Product code must consume semantic roles, not primitive colors. This lets themes change without rewriting product UI.

## Rules

- Use `surface.canvas` for the application background and `surface.base` for primary panels.
- Use `text.primary`, `text.secondary`, and `text.muted` according to hierarchy—not arbitrary opacity.
- Reserve `action.primary` for the highest-priority action in a region.
- Use status colors only for their named meaning and always pair them with text or an icon.
- Never place gold body text on a light surface. Use the darker light-theme accent role.

Dark is the canonical YOSSEUF expression. Light and high-contrast themes are fully supported alternatives, not separate brands.
