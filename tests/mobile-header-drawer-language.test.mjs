import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFileSync(resolve(root, path), "utf8");

function loadModule(path, mocks = {}) {
  const filename = resolve(root, path);
  const js = ts.transpileModule(read(path), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const compiled = { exports: {} };
  const require = (name) => {
    if (name in mocks) return mocks[name];
    if (name === "react/jsx-runtime") return { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }), Fragment: "Fragment" };
    throw new Error(`unexpected import ${name}`);
  };
  runInNewContext(js, { module: compiled, exports: compiled.exports, require }, { filename });
  return compiled.exports;
}

test("mobile locale resolves, toggles and labels like the web switch", () => {
  const lang = loadModule("mobile/src/i18n/language.ts");
  assert.equal(lang.MOBILE_LOCALE_STORAGE_KEY, "basoul.locale");
  assert.equal(lang.resolveMobileLocale("en"), "en");
  assert.equal(lang.resolveMobileLocale("fr"), "ar");
  assert.equal(lang.resolveMobileLocale(null), "ar");
  assert.equal(lang.nextMobileLocale("ar"), "en");
  assert.equal(lang.nextMobileLocale("en"), "ar");
  assert.equal(lang.localizedText("ar", "الحساب", "Account"), "الحساب");
  assert.equal(lang.localizedText("en", "الحساب", "Account"), "Account");
  assert.equal(lang.languageToggleLabel("ar"), "EN");
  assert.equal(lang.languageToggleLabel("en"), "عربي");
});

test("drawer lists every real mobile section exactly once, bilingual", () => {
  const { MOBILE_SECTIONS } = loadModule("mobile/src/navigation/sections.ts");
  const app = read("mobile/App.tsx");
  const union = app.match(/type ScreenName = ([^;]+);/)[1];
  const screens = [...union.matchAll(/"(\w+)"/g)].map((m) => m[1]).sort();
  assert.equal([...MOBILE_SECTIONS].map((s) => s.key).sort().join(","), screens.join(","));
  for (const section of MOBILE_SECTIONS) {
    assert.ok(section.ar.length > 1 && section.en.length > 1 && section.icon.length >= 1, section.key);
  }
});

test("organization monogram derives from the real name as logo fallback", () => {
  const bar = loadModule("mobile/src/organizations/OrganizationBar.tsx", {
    react: { useState: (v) => [v, () => {}] },
    "react-native": { View: "View", ScrollView: "ScrollView", Text: "Text", TouchableOpacity: "TouchableOpacity", Image: "Image", StyleSheet: { create: (s) => s } },
    "@basoul/yvl-adapter/native": { basoulYvlNative: { space: { lg: 20, sm: 8, xs: 4, md: 12, xl: 28 }, colors: { border: "#333", surface: "#111", textPrimary: "#fff", textSecondary: "#ccc", accentText: "#38B2F6", primary: "#2563EB" }, radius: { md: 10 } } },
    "../i18n/language": loadModule("mobile/src/i18n/language.ts"),
    "../i18n/LocalizedText": { Text: "Text" },
  });
  assert.equal(bar.organizationMonogram("شركة أركان"), "ش");
  assert.equal(bar.organizationMonogram("basoul os"), "B");
  assert.equal(bar.organizationMonogram("  "), "؟");
  const src = read("mobile/src/organizations/OrganizationBar.tsx");
  assert.match(src, /fontSize: 19/); // prominent organization name
  assert.match(src, /selected\.logoUrl/); // real logo renders when present
  assert.match(src, /organizationMonogram\(selected\.name\)/); // monogram fallback only
});

test("app header wires menu, language toggle and drawer to existing navigation", () => {
  const app = read("mobile/App.tsx");
  assert.match(app, /☰/);
  assert.match(app, /languageToggleLabel\(locale\)/);
  assert.match(app, /AsyncStorage\.setItem\(MOBILE_LOCALE_STORAGE_KEY/);
  assert.match(app, /<AppDrawer[\s\S]*?onNavigate=\{setScreen\}/);
  assert.match(app, /I18nManager\?\.forceRTL\?\.\(true\)/); // RTL preserved
  const drawer = read("mobile/src/components/AppDrawer.tsx");
  assert.match(drawer, /MOBILE_SECTIONS\.map/);
  assert.match(drawer, /onNavigate\(section\.key\); onClose\(\)/);
  assert.doesNotMatch(app + drawer, /row-reverse/);
  // Single coordinated top bar: controls side, centered lockup, account
  // side, organization bar after it (owner visual note 2027-01-01).
  assert.match(app, /styles\.topBar\}/);
  assert.doesNotMatch(app, /brandRow|accountBar/);
  assert.ok(app.indexOf("styles.topBar}") < app.indexOf("<OrganizationBar"), "top bar precedes organization bar");
});
