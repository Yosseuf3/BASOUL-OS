import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

// Owner parity mandate 2027-01-02: every main mobile screen body follows
// the existing locale switch (ar/en, no mixing), and privacy/terms are
// reachable inside the app from account settings with the approved text.
const SCREEN_FILES = [
  "mobile/src/features/dashboard/DashboardScreen.tsx",
  "mobile/src/features/projects/ProjectsScreen.tsx",
  "mobile/src/features/tasks/TasksScreen.tsx",
  "mobile/src/features/create/CreateTaskScreen.tsx",
  "mobile/src/features/timeline/TimelineScreen.tsx",
  "mobile/src/features/search/GlobalSearchScreen.tsx",
  "mobile/src/features/command-center/CommandCenterScreen.tsx",
  "mobile/src/features/auth/LoginScreen.tsx",
  "mobile/src/features/account/AccountScreen.tsx",
  "mobile/src/features/administration/AdministrationScreen.tsx",
  "mobile/src/features/administration/MembersScreen.tsx",
  "mobile/src/features/administration/OrganizationSettingsScreen.tsx",
  "mobile/src/features/government-transactions/GovernmentTransactionsScreen.tsx",
  "mobile/src/features/government-transactions/BaladyWebViewScreen.tsx",
  "mobile/src/features/architecture/architecture-review-screen.tsx",
];

test("every main screen body receives locale and renders through localizedText", async () => {
  for (const path of SCREEN_FILES) {
    const source = await read(path);
    assert.match(source, /locale\?: MobileLocale/, path);
    assert.match(source, /localizedText\(locale, ar, en\)/, path);
  }
  const app = await read("mobile/App.tsx");
  for (const screen of [
    "DashboardScreen", "ProjectsScreen", "TasksScreen", "CommandCenterScreen",
    "ArchitectureReviewScreen", "CreateTaskScreen", "TimelineScreen",
    "GlobalSearchScreen", "AdministrationScreen", "GovernmentTransactionsScreen",
    "AccountScreen", "LoginScreen",
  ]) {
    assert.match(app, new RegExp(`<${screen}[^>]*locale=\\{locale\\}`), screen);
  }
});

test("executive engines and dates follow the locale, Arabic by default", async () => {
  for (const path of [
    "mobile/src/decision/executive.ts",
    "mobile/src/executive/decisionEngine.ts",
    "mobile/src/executive/healthEngine.ts",
    "mobile/src/executive/predictiveEngine.ts",
    "mobile/src/executive/executiveKernel.ts",
  ]) {
    const source = await read(path);
    assert.match(source, /locale: MobileLocale = "ar"/, path);
  }
  const dates = await read("mobile/src/dates/riyadh.ts");
  assert.match(dates, /locale === "en" \? "en-GB" : "ar-SA"/);
});

test("known Arabic service errors are translated at display, unknown pass through", async () => {
  const language = await read("mobile/src/i18n/language.ts");
  assert.match(language, /export function localizedErrorMessage/);
  assert.match(language, /"هذه الشاشة مقصورة على مالك المؤسسة\.": "This screen is restricted to the organization owner\."/);
  assert.match(language, /return message;/);
});

test("privacy and terms open inside the app from account settings, approved text", async () => {
  const account = await read("mobile/src/features/account/AccountScreen.tsx");
  assert.match(account, /onOpenLegal\("privacy"\)/);
  assert.match(account, /onOpenLegal\("terms"\)/);
  const legal = await read("mobile/src/features/account/LegalScreen.tsx");
  assert.match(legal, /privacy: "https:\/\/os\.basoul\.net\/privacy"/);
  assert.match(legal, /terms: "https:\/\/os\.basoul\.net\/terms"/);
  assert.match(legal, /https:\/\/legal\.basoul\.net\/privacy\//);
  assert.match(legal, /<WebView/);
  const app = await read("mobile/App.tsx");
  assert.match(app, /<LegalScreen kind=\{legalKind\} locale=\{locale\}/);
});
