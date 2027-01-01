import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const element = (type, props) => ({ type, props });

function loadOrganizationBar() {
  const filename = resolve(root, "mobile/src/organizations/OrganizationBar.tsx");
  let state;
  const react = {
    useState(initial) {
      if (state === undefined) state = initial;
      return [state, (next) => { state = typeof next === "function" ? next(state) : next; }];
    },
  };
  const require = (name) => {
    if (name === "react") return react;
    if (name === "react/jsx-runtime") return { jsx: element, jsxs: element, Fragment: "Fragment" };
    if (name === "react-native") return { View: "View", ScrollView: "ScrollView", Text: "Text", TouchableOpacity: "TouchableOpacity", StyleSheet: { create: (styles) => styles } };
    if (name === "../i18n/language") return { localizedText: (locale, ar, en) => locale === "en" ? en : ar };
    if (name === "@basoul/yvl-adapter/native") return { basoulYvlNative: { space: { lg: 20, sm: 8, xs: 4, md: 12, xl: 28 }, colors: { border: "#333", surface: "#111", textPrimary: "#fff", textSecondary: "#ccc", accentText: "#38B2F6", primary: "#2563EB" }, radius: { md: 10 } } };
    return new Proxy({}, { get: (_, key) => String(key) });
  };
  const js = ts.transpileModule(readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const compiled = { exports: {} };
  runInNewContext(js, { module: compiled, exports: compiled.exports, require }, { filename });
  return compiled.exports.OrganizationBar;
}

function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== "object") return [];
  return [tree, ...nodes(tree.props?.children)];
}
const texts = (tree) => nodes(tree).filter((node) => node.type === "Text").map((node) => [].concat(node.props.children).join(""));

const memberships = [
  { userId: "u1", organizationId: "org-1", name: "شركة أركان", role: "owner" },
  { userId: "u1", organizationId: "org-2", name: "BASOUL OS E2E", role: "owner" },
];
const snapshot = { userId: "u1", memberships, selected: memberships[0], revision: 1 };

test("organization selector collapses to current organization after entering it", () => {
  const OrganizationBar = loadOrganizationBar();
  const tree = OrganizationBar({ snapshot, busy: false, onSelect() {}, onRefresh() {} });
  const shown = texts(tree);
  assert.ok(shown.some((text) => text.includes("شركة أركان")), "current organization stays visible");
  assert.ok(!shown.some((text) => text.includes("BASOUL OS E2E")), "other organizations are hidden until switching");
  assert.ok(!shown.includes("تحديث المؤسسة"), "refresh hides with the collapsed list");
  assert.ok(shown.includes("تبديل"), "compact switcher remains available");
});

test("switcher expands on demand, selects, and collapses again", () => {
  const OrganizationBar = loadOrganizationBar();
  let chosen = null;
  const props = { snapshot, busy: false, onSelect: (id) => { chosen = id; }, onRefresh() {} };
  let tree = OrganizationBar(props);
  const toggle = nodes(tree).find((node) => node.props?.accessibilityLabel === "تبديل المؤسسة");
  assert.ok(toggle);
  toggle.props.onPress();
  tree = OrganizationBar(props);
  assert.ok(texts(tree).some((text) => text.includes("BASOUL OS E2E")), "expanded list shows every organization");
  assert.ok(texts(tree).includes("تحديث المؤسسة"));
  const choice = nodes(tree).find((node) => node.type === "TouchableOpacity" && texts(node).some((text) => text.includes("BASOUL OS E2E")));
  choice.props.onPress();
  assert.equal(chosen, "org-2");
  tree = OrganizationBar(props);
  assert.ok(!texts(tree).some((text) => text.includes("BASOUL OS E2E")), "list collapses after selection");
});

test("mobile Arabic UI forces RTL without double-flipped rows", () => {
  const app = readFileSync(resolve(root, "mobile/App.tsx"), "utf8");
  assert.match(app, /I18nManager\?\.allowRTL\?\.\(true\)/);
  assert.match(app, /I18nManager\?\.forceRTL\?\.\(true\)/);
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(resolve(dir, entry.name)) : [resolve(dir, entry.name)]);
  for (const path of [resolve(root, "mobile/App.tsx"), ...walk(resolve(root, "mobile/src"))].filter((path) => /\.tsx?$/.test(path))) {
    assert.doesNotMatch(readFileSync(path, "utf8"), /row-reverse/, `${path} must not double-flip under forceRTL`);
  }
});

test("global header and government logo use transparent lockup, no blend box on iOS", () => {
  // Owner order 2027-01-01: app logo leads the page first (global header in
  // App.tsx), organization name/monogram after it; dashboard no longer
  // repeats the lockup.
  const app = readFileSync(resolve(root, "mobile/App.tsx"), "utf8");
  assert.ok(app.indexOf("BASOUL_OS_Lockup_Transparent.png") < app.indexOf("<OrganizationBar"), "app logo precedes organization bar");
  assert.doesNotMatch(readFileSync(resolve(root, "mobile/src/features/dashboard/DashboardScreen.tsx"), "utf8"), /BASOUL_OS_Lockup_Transparent/);
  for (const file of ["mobile/App.tsx", "mobile/src/features/government-transactions/GovernmentTransactionsScreen.tsx"]) {
    const src = readFileSync(resolve(root, file), "utf8");
    assert.match(src, /BASOUL_OS_Lockup_Transparent\.png/, file);
    assert.doesNotMatch(src, /mixBlendMode/, `${file}: lighten blend is Android-only and boxes the logo on iOS`);
  }
});

test("Arabic text alignment survives the forceRTL restart (no swapped right)", () => {
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(resolve(dir, entry.name)) : [resolve(dir, entry.name)]);
  for (const path of [resolve(root, "mobile/App.tsx"), ...walk(resolve(root, "mobile/src"))].filter((path) => /\.tsx?$/.test(path))) {
    for (const line of readFileSync(path, "utf8").split("\n")) {
      if (line.includes("input:")) continue; // TextInput does not mirror; physical right is correct
      assert.doesNotMatch(line, /textAlign: "right"/, `${path}: RN swaps left/right under RTL, explicit right lands left after restart`);
    }
  }
});
