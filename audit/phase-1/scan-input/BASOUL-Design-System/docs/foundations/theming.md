# Theming

Set `data-ys-theme` on the document root to `dark`, `light`, or `high-contrast`. Dark is the default when the attribute is absent.

```html
<html lang="ar" dir="rtl" data-ys-theme="dark">
```

Persist explicit user choice. If a product offers a system setting, resolve `prefers-color-scheme` in application code and update the attribute without a page reload. Components must reference semantic variables such as `--ys-surface-base`; primitive variables are for tooling and exceptional data visualization only.

High contrast is a first-class theme. OS forced-colors mode is separate and must be allowed to override authored colors.
