import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("welcome landing is public and honest about closed testing", () => {
  const page = read("app/welcome/page.tsx");
  assert.match(page, /اختبار مغلق/);
  assert.match(page, /closed testing/i);
  assert.match(page, /href="\/privacy"/);
  assert.match(page, /href="\/terms"/);
  assert.match(page, /legal\.basoul\.net\/account-deletion/);
  assert.doesNotMatch(page, /raw\.githubusercontent\.com/);
  assert.match(page, /BASOUL_Primary_Logo_Master\.png/);
});

test("session gate sends signed-out root visitors to welcome, app stays gated", () => {
  const template = read("app/template.tsx");
  assert.match(template, /"\/welcome"/);
  assert.match(template, /pathname === "\/" \? "\/welcome" : "\/login"/);
});

test("robots and sitemap expose only the public landing", () => {
  const robots = read("app/robots.ts");
  assert.match(robots, /allow: \["\/welcome", "\/privacy", "\/terms", "\/sitemap\.xml"\]/);
  assert.match(robots, /disallow: "\/"/);
  const sitemap = read("app/sitemap.ts");
  assert.match(sitemap, /https:\/\/os\.basoul\.net\/welcome/);
  assert.doesNotMatch(sitemap, /login|onboarding|administration/);
});

test("search console verification tag stays in root metadata", () => {
  const layout = read("app/layout.tsx");
  assert.match(
    layout,
    /verification: \{ google: "oOHwMTW3cMju37DGYrvPoZiouyIKMpSuer1V49dEb5c" \}/,
  );
});

test("signup and login stay consistent with the closed-test landing", () => {
  const signup = read("app/signup/page.tsx");
  const login = read("app/login/page.tsx");
  assert.doesNotMatch(signup, /supabase\.auth\.signUp/);
  assert.match(signup, /اختبار مغلق/);
  assert.match(signup, /mailto:yosseuf\.radwan@gmail\.com/);
  assert.match(signup, /طلب الانضمام لاختبار BASOUL OS المغلق/);
  assert.match(signup, /href="\/login"/);
  assert.match(signup, /legal\.basoul\.net\/privacy/);
  assert.match(signup, /legal\.basoul\.net\/account-deletion/);
  assert.doesNotMatch(login, /إنشاء حساب جديد/);
  assert.match(login, /اطلب الانضمام للاختبار المغلق/);
  assert.match(login, /href="\/signup"/);
});

test("welcome share metadata uses the approved logo asset unchanged", () => {
  const og = read("app/welcome/opengraph-image.tsx");
  assert.match(og, /brand\/basoul\/assets\/primary-logo\/BASOUL_Primary_Logo_Master\.png/);
  assert.match(og, /width: 1200, height: 630/);
  const twitter = read("app/welcome/twitter-image.tsx");
  assert.match(twitter, /from "\.\/opengraph-image"/);
  const layout = read("app/welcome/layout.tsx");
  assert.match(layout, /summary_large_image/);
  assert.match(layout, /alternateLocale: \["en_US"\]/);
  const config = read("next.config.mjs");
  assert.match(config, /outputFileTracingIncludes/);
  assert.match(config, /BASOUL_Primary_Logo_Master\.png/);
});

test("welcome declares Arabic/English hreflang alternates that really switch language", () => {
  const layout = read("app/welcome/layout.tsx");
  assert.match(layout, /ar: WELCOME_URL/);
  assert.match(layout, /en: WELCOME_EN_URL/);
  assert.match(layout, /"x-default": WELCOME_URL/);
  assert.match(layout, /welcome\?lang=en/);
  const sitemap = read("app/sitemap.ts");
  assert.match(sitemap, /alternates: \{/);
  assert.match(sitemap, /welcome\?lang=en/);
  const provider = read("components/i18n/language-provider.tsx");
  assert.match(provider, /get\("lang"\)/);
});

test("welcome product preview is a declared simulation, not a fake screenshot", () => {
  const page = read("app/welcome/page.tsx");
  assert.match(page, /محاكاة توضيحية معلنة/);
  assert.match(page, /declared illustrative simulation/i);
  assert.match(page, /ليست لقطة من حساب حقيقي/);
  assert.match(page, /not a screenshot of a real account/i);
});

test("legal pages are public, in the sitemap, and match actual data handling", () => {
  const template = read("app/template.tsx");
  assert.match(template, /"\/privacy"/);
  assert.match(template, /"\/terms"/);
  const sitemap = read("app/sitemap.ts");
  assert.match(sitemap, /https:\/\/os\.basoul\.net\/privacy/);
  assert.match(sitemap, /https:\/\/os\.basoul\.net\/terms/);
  const privacy = read("app/privacy/page.tsx");
  for (const provider of ["Supabase", "Vercel", "Sentry", "OpenAI"]) {
    assert.match(privacy, new RegExp(provider));
  }
  assert.match(privacy, /المعاملات الحكومية/);
  assert.match(privacy, /لا يتضمن.*إعلاني|معرّف إعلاني/);
  const terms = read("app/terms/page.tsx");
  assert.match(terms, /اختبار مغلق/);
  assert.match(terms, /18/);
});
