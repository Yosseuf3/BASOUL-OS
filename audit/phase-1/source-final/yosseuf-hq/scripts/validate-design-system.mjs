import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const foundation = read("app/foundation.css");
const productCss = read("app/globals.css");
const page = read("app/page.tsx");
const layout = read("app/layout.tsx");
const errors = [];

const expectedFoundationHash = "ce06f27eae799bac80a8e09aa7a80fad52171d95112258df18711a057709a0f4";
const actualFoundationHash = createHash("sha256").update(foundation.replace(/\r\n/g, "\n")).digest("hex");
if (actualFoundationHash !== expectedFoundationHash) errors.push("app/foundation.css differs from the approved Foundation v1.0.0 artifact");

for (const token of [
  "--ys-surface-canvas", "--ys-surface-base", "--ys-text-primary", "--ys-text-muted",
  "--ys-border-default", "--ys-action-primary", "--ys-focus-ring", "--ys-status-success",
  "--ys-space-6", "--ys-radius-md", "--ys-shadow-md", "--ys-motion-duration-normal",
]) {
  if (!foundation.includes(token)) errors.push(`Foundation artifact is missing ${token}`);
}

if (!productCss.includes('@import "./foundation.css"')) errors.push("product CSS must import Foundation before component styles");
if (/(#[0-9a-f]{3,8}\b|rgba?\(|hsla?\()/i.test(productCss)) errors.push("product CSS contains a raw color");
if (/--(ink|paper|lime|line|muted)\s*:/i.test(productCss)) errors.push("product CSS contains a legacy visual custom property");
const governedDeclarations = productCss.matchAll(/(?:margin(?:-[a-z]+)?|padding(?:-[a-z]+)?|gap|border-radius|box-shadow|transition(?:-duration)?|animation(?:-duration)?)\s*:\s*([^;]+);/gi);
for (const match of governedDeclarations) {
  const value = match[1].trim();
  if (!/var\(|calc\(|clamp\(|min\(|max\(|^(?:0|auto|none|currentColor|transparent)$/i.test(value)) {
    errors.push(`product CSS contains a raw governed value: ${match[0]}`);
  }
}
if (/(?:margin|padding|border)-(?:left|right)|(?:^|[;{\s])(left|right)\s*:/im.test(productCss)) errors.push("product CSS uses physical directional properties instead of RTL-safe logical properties");
if (!productCss.includes(":focus-visible") && !foundation.includes(":focus-visible")) errors.push("keyboard focus treatment is missing");
if (!productCss.includes("prefers-reduced-motion")) errors.push("reduced-motion treatment is missing");
if (!productCss.includes("forced-colors")) errors.push("forced-colors treatment is missing");
if (!productCss.includes("@media (max-width: 40rem)")) errors.push("small-screen responsive treatment is missing");

if (/(#[0-9a-f]{3,8}\b|rgba?\(|hsla?\()/i.test(page)) errors.push("product TSX contains a raw color");
if (!layout.includes('dir="ltr"') || !layout.includes('data-ys-theme="dark"')) errors.push("document direction or Foundation theme is missing");
for (const contract of ["skip-link", 'aria-current={section === item ? "page" : undefined}', "prefers-reduced-motion", "ys-visually-hidden"]) {
  if (!page.includes(contract)) errors.push(`accessibility contract is missing: ${contract}`);
}

if (errors.length) {
  console.error("Design-system validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Foundation v1.0.0 compliance verified: semantic visuals, RTL-safe layout, focus, reduced motion, forced colors, and responsive contracts.");
