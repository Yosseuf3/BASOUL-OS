import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("welcome landing is public and honest about closed testing", () => {
  const page = read("app/welcome/page.tsx");
  assert.match(page, /اختبار مغلق/);
  assert.match(page, /closed testing/i);
  assert.match(page, /legal\.basoul\.net\/privacy/);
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
  assert.match(robots, /allow: \["\/welcome", "\/sitemap\.xml"\]/);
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
