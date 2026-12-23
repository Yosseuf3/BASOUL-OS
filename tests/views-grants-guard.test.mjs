import assert from "node:assert/strict";
import { test } from "node:test";
import { readdir, readFile } from "node:fs/promises";

// Guard against the grants pattern audited live in production on 2026-12-23: views
// without security_invoker bypass RLS, and Supabase default grants leave
// anon/authenticated holding REFERENCES/TRIGGER/TRUNCATE (and anon
// holding SELECT on legacy tables). New migrations must not reintroduce
// either. A deliberate anon grant is allowed only with a documented
// justification comment in the same migration:
//   -- anon-grant-justified: <why this must be public>

const dir = new URL("../supabase/migrations/", import.meta.url);

// Strip SQL comments so prose like "never grant this to anon" in a
// comment is not mistaken for a grant statement. The justification
// marker itself lives in a comment, so it is checked on the raw text.
function stripComments(sql) {
  return sql.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/--[^\n]*/g, " ");
}

async function migrations() {
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  assert.ok(files.length > 0, "no migrations found");
  return Promise.all(
    files.map(async (f) => {
      const raw = await readFile(new URL(f, dir), "utf8");
      return { name: f, raw, sql: stripComments(raw) };
    }),
  );
}

test("every public view is created with security_invoker", async () => {
  for (const { name, sql } of await migrations()) {
    const views = sql.match(/create\s+(or\s+replace\s+)?view\b/gi) ?? [];
    if (views.length === 0) continue;
    const invokers = sql.match(/security_invoker\s*=\s*true/gi) ?? [];
    assert.ok(
      invokers.length >= views.length,
      `${name}: ${views.length} view(s) but ${invokers.length} security_invoker=true`,
    );
  }
});

test("materialized views explicitly revoke anon/public", async () => {
  for (const { name, raw, sql } of await migrations()) {
    const views = sql.match(/create\s+(or\s+replace\s+)?materialized\s+view\b/gi) ?? [];
    if (views.length === 0) continue;
    // Materialized views cannot use security_invoker; they must not be
    // readable by anon/public unless justified.
    const justified = /anon-grant-justified:/i.test(raw);
    const revoked = /revoke\s+[^;]*\bfrom\s+[^;]*\b(anon|public)\b/i.test(sql);
    assert.ok(
      justified || revoked,
      `${name}: materialized view without anon/public revoke or justification`,
    );
  }
});

test("no anon table/view grant without documented justification", async () => {
  for (const { name, raw, sql } of await migrations()) {
    const grants = sql.match(/grant\s+[^;]*\bto\s+[^;]*\banon\b[^;]*;/gi) ?? [];
    if (grants.length === 0) continue;
    assert.match(
      raw,
      /anon-grant-justified:\s*\S/i,
      `${name}: grant to anon without an "anon-grant-justified:" comment`,
    );
  }
});

test("excess-privilege revocation migration stays in place", async () => {
  const sql = await readFile(
    new URL("20261223190000_revoke_excess_privileges.sql", dir),
    "utf8",
  );
  assert.match(
    sql,
    /revoke references, trigger, truncate on public\.%I from anon, authenticated, public/,
  );
  for (const table of [
    "ai_assistant_usage",
    "ai_knowledge",
    "ai_logs",
    "ai_settings",
  ]) {
    assert.match(sql, new RegExp(`'${table}'`), `missing ${table}`);
  }
  assert.match(sql, /revoke all on public\.%I from anon, public/);
  assert.match(sql, /alter view public\.%I set \(security_invoker = true\)/);
  assert.match(
    sql,
    /alter default privileges in schema public\s+revoke references, trigger, truncate on tables from anon, authenticated, public/,
  );
  assert.match(
    sql,
    /alter default privileges in schema public\s+revoke all on tables from anon/,
  );
});

test("ai tables correction targets the actual production tables", async () => {
  // 20261223190000 named four ai_* tables that do not exist in
  // production, so its anon revoke was a silent no-op; the actual
  // tables were revoked manually on 2026-12-23 and the correction
  // migration records that. Pin the actual names here, and keep the
  // wrong names out of executable SQL so the mismatch cannot recur
  // unnoticed (they may still appear in explanatory comments).
  const raw = await readFile(
    new URL(
      "20261223200000_revoke_anon_ai_tables_correction.sql",
      dir,
    ),
    "utf8",
  );
  const sql = stripComments(raw);
  for (const table of [
    "ai_memories",
    "ai_messages",
    "ai_personality_profiles",
    "ai_sessions",
  ]) {
    assert.match(sql, new RegExp(`'${table}'`), `missing ${table}`);
  }
  for (const wrong of [
    "ai_assistant_usage",
    "ai_knowledge",
    "ai_logs",
    "ai_settings",
  ]) {
    assert.doesNotMatch(
      sql,
      new RegExp(`'${wrong}'`),
      `correction must not target nonexistent ${wrong}`,
    );
  }
  assert.match(sql, /revoke all on public\.%I from anon, public/);
  // A missing table must be loud, not a silent skip.
  assert.match(sql, /raise notice/);
});
