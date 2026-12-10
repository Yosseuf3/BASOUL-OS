import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const readJson = async (file) => JSON.parse(await readFile(path.join(root, file), "utf8"));
const tokens = await readJson("packages/tokens/src/tokens.json");
const themes = await readJson("packages/tokens/src/themes.json");

function flatten(object, prefix = "", result = {}) {
  for (const [key, value] of Object.entries(object)) {
    const name = prefix ? `${prefix}-${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) flatten(value, name, result);
    else result[name] = value;
  }
  return result;
}

const cssName = (name) => `--ys-${name.replaceAll(".", "-").replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
const block = (selector, values) => `${selector} {\n${Object.entries(values).map(([key, value]) => `  ${cssName(key)}: ${value};`).join("\n")}\n}`;
const primitives = flatten(tokens);
const css = [
  "/* Generated from @yosseuf/tokens. Do not edit. */",
  block(":root", primitives),
  block(':root, [data-ys-theme="dark"]', themes.dark),
  block('[data-ys-theme="light"]', themes.light),
  block('[data-ys-theme="high-contrast"]', themes.highContrast),
  "@media (prefers-color-scheme: light) { :root[data-ys-theme=\"system\"] { color-scheme: light; } }"
].join("\n\n") + "\n";

const tokenDist = path.join(root, "packages/tokens/dist");
const cssDist = path.join(root, "packages/css/dist");
const themeDist = path.join(root, "packages/themes/dist");
for (const dir of [tokenDist, cssDist, themeDist]) { await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true }); }
await cp(path.join(root, "packages/tokens/src"), tokenDist, { recursive: true });
await writeFile(path.join(cssDist, "tokens.css"), css);
await cp(path.join(root, "packages/css/src/foundation.css"), path.join(cssDist, "foundation.css"));
await writeFile(path.join(cssDist, "index.css"), '@import "./tokens.css";\n@import "./foundation.css";\n');

const native = Object.fromEntries(Object.entries(themes).map(([themeName, theme]) => [themeName, {
  colors: Object.fromEntries(Object.entries(theme).filter(([key]) => key !== "color-scheme").map(([key, value]) => [key.replace(/\.([a-z])/g, (_, char) => char.toUpperCase()), value])),
  space: Object.fromEntries(Object.entries(tokens.space).map(([key, value]) => [key, Number.parseFloat(value) * (value.endsWith("rem") ? 16 : 1)])),
  radius: Object.fromEntries(Object.entries(tokens.radius).map(([key, value]) => [key, value === "9999px" ? 9999 : Number.parseFloat(value) * (value.endsWith("rem") ? 16 : 1)]))
}]));
await writeFile(path.join(themeDist, "native.js"), `export const nativeThemes = ${JSON.stringify(native, null, 2)};\nexport const nativeDarkTheme = nativeThemes.dark;\nexport const nativeLightTheme = nativeThemes.light;\n`);
await writeFile(path.join(themeDist, "index.js"), `export { themes, darkTheme, lightTheme, highContrastTheme } from "@yosseuf/tokens";\n`);
console.log("Built tokens, CSS, and native theme artifacts.");
