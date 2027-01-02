import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(resolve(dir, entry.name)) : [resolve(dir, entry.name)]);
const mobileFiles = [resolve(root, "mobile/App.tsx"), ...walk(resolve(root, "mobile/src"))].filter((path) => /\.tsx?$/.test(path));

function loadLanguage() {
  const filename = resolve(root, "mobile/src/i18n/language.ts");
  const js = ts.transpileModule(readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
  const compiled = { exports: {} };
  runInNewContext(js, { module: compiled, exports: compiled.exports, require: () => ({}) }, { filename });
  return compiled.exports;
}

test("layout direction follows the active language", () => {
  const lang = loadLanguage();
  assert.equal(lang.layoutDirection("en"), "ltr");
  assert.equal(lang.layoutDirection("ar"), "rtl");
});

test("root containers carry the locale direction (English LTR, Arabic RTL)", () => {
  const app = readFileSync(resolve(root, "mobile/App.tsx"), "utf8");
  assert.match(app, /direction: layoutDirection\(locale\)/, "App root must switch direction with locale");
  const login = readFileSync(resolve(root, "mobile/src/features/auth/LoginScreen.tsx"), "utf8");
  assert.match(login, /direction: layoutDirection\(locale\)/, "Login must switch direction with locale");
  const screen = readFileSync(resolve(root, "mobile/src/components/Screen.tsx"), "utf8");
  assert.doesNotMatch(screen, /direction: "rtl"/, "Screen must inherit root direction, not pin RTL");
});

test("no text style forces RTL writing direction (owner device note 2027-01-02)", () => {
  // Forced writingDirection "rtl" pinned English text to the right edge
  // with the sentence period rendered first. textAlign "auto" without a
  // forced writingDirection aligns each string by its own language.
  for (const path of mobileFiles) {
    assert.doesNotMatch(readFileSync(path, "utf8"), /writingDirection: "rtl"/, `${path}: forced RTL writing direction breaks English alignment`);
  }
});

test("Arabic-only section bodies stay pinned RTL until localized", () => {
  const ui = readFileSync(resolve(root, "mobile/src/features/sections/section-ui.tsx"), "utf8");
  assert.match(ui, /direction: "rtl"/, "section bodies are Arabic-only; English mode must not flip them");
});

test("localized text wrapper derives writing direction from the active locale", () => {
  const wrapper = readFileSync(resolve(root, "mobile/src/i18n/LocalizedText.tsx"), "utf8");
  assert.match(wrapper, /writingDirection: layoutDirection.locale./, "Text/TextInput must derive writingDirection from locale");
  assert.match(wrapper, /textAlign: "auto"/, "Text/TextInput must keep automatic alignment");
  for (const path of mobileFiles) {
    if (path.endsWith("LocalizedText.tsx")) continue;
    assert.doesNotMatch(readFileSync(path, "utf8"), /import \{[^}]*\bText(Input)?\b[^}]*\} from "react-native"/, `$${path}: import Text/TextInput from LocalizedText, not react-native`);
  }
  const app = readFileSync(resolve(root, "mobile/App.tsx"), "utf8");
  assert.match(app, /<LocaleProvider locale=.locale.>/, "App exits must provide the active locale");
  const ui = readFileSync(resolve(root, "mobile/src/features/sections/section-ui.tsx"), "utf8");
  assert.match(ui, /<LocaleProvider locale="ar">/, "Arabic-only sections must provide the Arabic locale");
  assert.doesNotMatch(ui, /textAlign="right"/, "section inputs must align from the Arabic locale, not a forced right alignment");
});
