# Accessibility standard

Foundation v1 targets WCAG 2.2 AA for product interfaces.

- Normal text contrast: at least 4.5:1; large text and essential UI graphics: at least 3:1.
- All actions are keyboard reachable and show a visible `:focus-visible` ring.
- Touch targets should be at least 44×44 CSS pixels.
- Meaning is never conveyed through color alone.
- Forms have persistent labels, programmatic error associations, and actionable error copy.
- Dialogs manage focus, expose a name, and return focus on close.
- Live updates use the least disruptive appropriate live region.
- RTL and 200% text zoom are release criteria.
- Motion respects `prefers-reduced-motion`.

Automated contrast tests cover core theme pairs. Product teams remain responsible for content, focus order, accessible names, interaction behavior, and assistive-technology testing.
