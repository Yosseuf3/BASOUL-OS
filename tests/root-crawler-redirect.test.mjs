import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("signed-out root requests redirect server-side to /welcome", () => {
  const proxy = read("proxy.ts");
  assert.match(proxy, /SESSION_HINT_COOKIE = "basoul\.session"/);
  assert.match(proxy, /request\.nextUrl\.pathname === "\/"/);
  assert.match(proxy, /request\.cookies\.get\(SESSION_HINT_COOKIE\)\?\.value !== "1"/);
  assert.match(proxy, /welcome\.pathname = "\/welcome"/);
  assert.match(proxy, /NextResponse\.redirect\(welcome, 307\)/);
  assert.match(proxy, /matcher: \["\/",/);
});

test("session hint cookie syncs with auth state and holds no token", () => {
  const supabase = read("lib/supabase.ts");
  assert.match(supabase, /onAuthStateChange\(\(_event, session\)/);
  assert.match(supabase, /"basoul\.session=1; Path=\/; Max-Age=2592000; SameSite=Lax"/);
  assert.match(supabase, /"basoul\.session=; Path=\/; Max-Age=0; SameSite=Lax"/);
  assert.doesNotMatch(supabase, /basoul\.session=\$\{/);
});
