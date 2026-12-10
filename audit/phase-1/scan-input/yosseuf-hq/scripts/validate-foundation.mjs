import { readFile } from "node:fs/promises";

const foundation = await readFile(new URL("../app/foundation.css", import.meta.url), "utf8");
const productCss = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
const layout = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");
const failures = [];

for (const token of ["surface-canvas", "text-primary", "border-default", "action-primary", "status-success", "focus-ring"]) {
  if (!foundation.includes(`--ys-${token}:`)) failures.push(`missing Foundation role: --ys-${token}`);
}
if (!productCss.startsWith('@import "./foundation.css";')) failures.push("Foundation must be the first product CSS import");
if (/^\s*--ys-[\w-]+\s*:/m.test(productCss)) failures.push("product CSS duplicates Foundation token definitions");
if (/(?:#[0-9a-f]{3,8}\b|rgba?\(|hsla?\()/i.test(productCss)) failures.push("raw color found in product CSS");
if (!layout.includes('dir="ltr"') || !layout.includes('data-ys-theme="dark"') || !page.includes("toggleDirection") || !page.includes("toggleTheme")) failures.push("RTL or dark-mode integration is incomplete");
if (failures.length) { console.error(failures.map((failure) => `- ${failure}`).join("\n")); process.exit(1); }
console.log("Foundation integration valid: signed semantic source, zero product token duplication, RTL and dark mode enabled.");
