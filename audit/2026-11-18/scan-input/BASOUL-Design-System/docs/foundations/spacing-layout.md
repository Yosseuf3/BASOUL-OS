# Spacing and layout

The spacing scale uses a compact 4px/2px-derived rhythm compatible with the existing YOSSEUF web and native products. Use logical properties (`margin-inline-start`, `padding-inline`) so layout mirrors correctly in RTL.

Interactive controls are at least 44px tall (`size.controlMd`). Compact 32px controls are allowed only in pointer-dense desktop tooling and still need a 44px effective hit target. Content containers cap line length and preserve a 16px minimum viewport gutter.

Use radius `md` for controls, `lg` for cards, and `xl` for feature panels or modals. `full` is reserved for pills, avatars, and circular controls.
