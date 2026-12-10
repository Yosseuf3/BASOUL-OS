# Components

Components v1 builds the product layer directly on Foundation semantic roles. Import Foundation CSS once, then component CSS and only the components used by the screen.

```tsx
import { Button } from "@yosseuf/components";
import "@yosseuf/components/styles.css";

<Button variant="primary">Create project</Button>
```

## Contract

- Components forward refs and native HTML attributes.
- Buttons default to `type="button"` to prevent accidental form submission.
- Form controls require a visible label and connect hints or errors with `aria-describedby`.
- Loading buttons remain labelled and expose `aria-busy`.
- Layout uses logical properties and works in both RTL and LTR.
- Product overrides use `className`; internal class names are stable within a major version.
