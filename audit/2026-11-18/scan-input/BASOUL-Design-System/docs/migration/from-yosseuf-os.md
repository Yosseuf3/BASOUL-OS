# Migrating from YOSSEUF OS styles

Foundation v1 consolidates the approved web and mobile palettes around the newer cross-platform tokens.

| Legacy | Foundation role |
| --- | --- |
| `--bg`, mobile `background` | `--ys-surface-canvas` |
| `--panel`, mobile `surface` | `--ys-surface-base` |
| `--panel-soft` | `--ys-surface-subtle` |
| `--panel-raised` | `--ys-surface-raised` |
| `--text`, mobile `text` | `--ys-text-primary` |
| `--muted`, mobile `muted` | `--ys-text-muted` |
| `--line`, mobile `border` | `--ys-border-default` |
| `--gold`, mobile `gold` | `--ys-action-primary` |
| `--success` | `--ys-status-success` |
| `--danger` | `--ys-status-danger` |

Replace raw values incrementally. Import `@yosseuf/css/tokens.css` before legacy styles, map old custom properties to the new semantic properties at the application root, then migrate component references. New code must use only Foundation roles.

The canonical background changes from web `#090b0d` to cross-platform `#080b0d`; panel from `#121518` to `#111519`; gold from `#c9a24a` to `#d7ad43`. These changes align web with the approved mobile/PWA manifest and improve a single-source workflow.
