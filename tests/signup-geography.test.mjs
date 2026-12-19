import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";

test("login routes new visitors to the closed-test join request, not account creation", async () => {
  const login = await readFile(new URL("../app/login/page.tsx", import.meta.url), "utf8");
  const signup = await readFile(new URL("../app/signup/page.tsx", import.meta.url), "utf8");
  assert.match(login, /href="\/signup"/);
  assert.match(login, /basoul-signup-cta/);
  assert.match(login, /اطلب الانضمام للاختبار المغلق/);
  assert.match(login, /Request to join the closed test/);
  assert.doesNotMatch(login, /إنشاء حساب جديد/);
  assert.doesNotMatch(login, /Create new account/);
  assert.doesNotMatch(signup, /supabase\.auth\.signUp/);
  assert.doesNotMatch(signup, /<form/);
  assert.match(signup, /router\.replace\("\/onboarding"\)/);
  assert.doesNotMatch(signup, /createOwnedOrganization/);
});

test("signup route remains public through the global session gate", async () => {
  const template = await readFile(new URL("../app/template.tsx", import.meta.url), "utf8");
  assert.match(template, /const PUBLIC_PATHS = new Set\(\[[\s\S]*"\/signup"[\s\S]*\]\);/);
  assert.match(template, /const publicPath = PUBLIC_PATHS\.has\(pathname\);/);
  assert.match(template, /if \(publicPath\) \{\s*setReady\(true\);\s*return;\s*\}/);
});

test("signup is an honest closed-test join request with tester sign-in", async () => {
  const signup = await readFile(new URL("../app/signup/page.tsx", import.meta.url), "utf8");
  assert.match(signup, /اختبار مغلق/);
  assert.match(signup, /closed testing/i);
  assert.match(signup, /public sign-up is not open yet/);
  assert.match(signup, /mailto:yosseuf\.radwan@gmail\.com/);
  assert.match(signup, /طلب الانضمام لاختبار BASOUL OS المغلق/);
  assert.match(signup, /href="\/login"/);
  assert.match(signup, /تسجيل الدخول للمختبرين/);
  assert.match(signup, /Tester sign in/);
  assert.match(signup, /legal\.basoul\.net\/privacy/);
  assert.match(signup, /legal\.basoul\.net\/account-deletion/);
  assert.doesNotMatch(signup, /type="password"/);
  assert.doesNotMatch(signup, /organization_id/);
});

test("owner onboarding uses cascading country region and city selectors", async () => {
  const onboarding = await readFile(new URL("../app/onboarding/page.tsx", import.meta.url), "utf8");
  assert.match(onboarding, /level=countries/);
  assert.match(onboarding, /level: "cities"/);
  assert.match(onboarding, /changeCountry/);
  assert.match(onboarding, /changeRegion/);
  assert.match(onboarding, /<select required value=\{countryCode\}/);
  assert.match(onboarding, /value=\{region\}/);
  assert.match(onboarding, /value=\{city\}/);
});

test("owner can manage the organization profile after onboarding", async () => {
  const settingsPage = await readFile(new URL("../app/settings/organization/page.tsx", import.meta.url), "utf8");
  const settingsService = await readFile(new URL("../lib/organizations/settings.ts", import.meta.url), "utf8");
  const switcher = await readFile(new URL("../components/shell/workspace-switcher.tsx", import.meta.url), "utf8");
  assert.match(settingsService, /membership\.role !== "owner"/);
  assert.match(settingsService, /organization_profiles/);
  assert.match(settingsService, /\.update\(/);
  assert.match(settingsPage, /updateOrganizationProfileSettings/);
  assert.match(settingsPage, /level=countries/);
  assert.match(settingsPage, /level: "cities"/);
  assert.match(switcher, /\/settings\/organization/);
  assert.match(switcher, /role === "owner"/);
});

test("geography provider remains server-side and validates supported levels", async () => {
  const route = await readFile(new URL("../app/api/geography/route.ts", import.meta.url), "utf8");
  assert.match(route, /countriesnow\.space/);
  assert.match(route, /level === "countries"/);
  assert.match(route, /level === "cities"/);
  assert.match(route, /unsupported geography level/);
  assert.match(route, /Geography data is temporarily unavailable/);
});
