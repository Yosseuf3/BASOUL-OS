import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";

// End-to-end login -> dashboard flow against a SAFE local environment.
//
// What is real here:
//   - The app's own modules, transpiled and executed: lib/supabase.ts
//     (client creation + session-hint cookie sync), lib/organizations/
//     onboarding.ts + administration.ts (resolveOrganizationAccess, the
//     exact call app/onboarding/page.tsx makes before sending a member to
//     "/" — the dashboard), and proxy.ts (the root gate).
//   - The real @supabase/supabase-js client talking HTTP to a local server.
//   - The exact auth call app/login/page.tsx makes:
//     supabase.auth.signInWithPassword({ email, password }).
//
// What is simulated, honestly: the Supabase backend. Staging is paused
// (Free-plan limit) and production data must never be used in tests, so a
// local HTTP server emulates the GoTrue / PostgREST / Edge Functions wire
// protocol with synthetic users and memberships, including the RLS-shaped
// rule that a caller only ever sees their own membership rows. This proves
// the client flow, cookie gate, tenant isolation at the query layer, and
// error handling — it does NOT prove production RLS policies, the real
// organization-admin function, or browser rendering. See
// docs/qa/E2E_LOGIN_DASHBOARD.md for the limits and the staging upgrade path.
//
// No secrets: the anon key and passwords below are synthetic fixtures for
// the local server only and grant access to nothing outside this process.

const root = fileURLToPath(new URL("../", import.meta.url));
const requireFromHere = createRequire(import.meta.url);

const ANON_KEY = "e2e-local-anon-key-not-a-secret";
const USERS = {
  member: {
    id: "11111111-1111-4111-8111-111111111111",
    email: "member@e2e.basoul.test",
    password: "e2e-synthetic-password",
    memberships: [
      {
        organization_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        user_id: "11111111-1111-4111-8111-111111111111",
        role: "owner",
        status: "active",
        created_at: "2026-01-01T00:00:00Z",
      },
    ],
  },
  outsider: {
    id: "22222222-2222-4222-8222-222222222222",
    email: "outsider@e2e.basoul.test",
    password: "e2e-synthetic-password",
    memberships: [
      {
        organization_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        user_id: "22222222-2222-4222-8222-222222222222",
        role: "member",
        status: "active",
        created_at: "2026-01-01T00:00:00Z",
      },
    ],
  },
  noOrg: {
    id: "33333333-3333-4333-8333-333333333333",
    email: "no-org@e2e.basoul.test",
    password: "e2e-synthetic-password",
    memberships: [],
  },
};
const byEmail = new Map(Object.values(USERS).map((u) => [u.email, u]));
const byToken = new Map(
  Object.values(USERS).map((u) => [`e2e-access-token-${u.id}`, u]),
);

const requests = [];
let server;
let baseUrl;

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

before(async () => {
  server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toString("utf8");
    const body = raw ? JSON.parse(raw) : {};
    requests.push(`${req.method} ${url.pathname}`);

    // Every Supabase call must carry the anon key, like production.
    if (req.headers.apikey !== ANON_KEY) {
      return sendJson(res, 401, { message: "Invalid API key" });
    }
    const bearer = (req.headers.authorization ?? "").replace(/^Bearer /, "");
    const caller = byToken.get(bearer) ?? null;

    // GoTrue: password grant (the login page's call).
    if (req.method === "POST" && url.pathname === "/auth/v1/token") {
      const user = byEmail.get(body.email);
      if (!user || user.password !== body.password) {
        return sendJson(res, 400, {
          error: "invalid_grant",
          error_description: "Invalid login credentials",
        });
      }
      return sendJson(res, 200, {
        access_token: `e2e-access-token-${user.id}`,
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        refresh_token: `e2e-refresh-token-${user.id}`,
        user: {
          id: user.id,
          aud: "authenticated",
          role: "authenticated",
          email: user.email,
          app_metadata: { provider: "email" },
          user_metadata: {},
          created_at: "2026-01-01T00:00:00Z",
        },
      });
    }
    if (req.method === "GET" && url.pathname === "/auth/v1/user") {
      if (!caller) return sendJson(res, 401, { message: "invalid JWT" });
      return sendJson(res, 200, {
        id: caller.id,
        aud: "authenticated",
        role: "authenticated",
        email: caller.email,
        app_metadata: { provider: "email" },
        user_metadata: {},
        created_at: "2026-01-01T00:00:00Z",
      });
    }
    if (req.method === "POST" && url.pathname === "/auth/v1/logout") {
      res.writeHead(204);
      return res.end();
    }

    // Edge Function used by acceptPendingInvitations().
    if (req.method === "POST" && url.pathname === "/functions/v1/organization-admin") {
      if (!caller) return sendJson(res, 401, { error: "unauthorized" });
      return sendJson(res, 200, { accepted: 0 });
    }

    // PostgREST: organization_memberships with RLS-shaped scoping — a caller
    // only ever receives their own rows; anonymous callers receive none.
    if (req.method === "GET" && url.pathname === "/rest/v1/organization_memberships") {
      let rows = caller ? [...caller.memberships] : [];
      const status = url.searchParams.get("status");
      if (status?.startsWith("eq.")) {
        rows = rows.filter((row) => row.status === status.slice(3));
      }
      rows.sort((a, b) => a.created_at.localeCompare(b.created_at));
      const limit = Number(url.searchParams.get("limit") ?? rows.length);
      rows = rows.slice(0, limit);
      const wantsObject = (req.headers.accept ?? "").includes(
        "application/vnd.pgrst.object+json",
      );
      if (wantsObject) {
        if (rows.length === 0) {
          return sendJson(res, 406, {
            code: "PGRST116",
            details: "The result contains 0 rows",
            message: "JSON object requested, multiple (or no) rows returned",
          });
        }
        return sendJson(res, 200, rows[0]);
      }
      return sendJson(res, 200, rows);
    }

    return sendJson(res, 404, { message: `unhandled ${req.method} ${url.pathname}` });
  });
  await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  // Point the real app client at the local backend before loading it.
  process.env.NEXT_PUBLIC_SUPABASE_URL = baseUrl;
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = ANON_KEY;
});

after(async () => {
  await new Promise((resolveClose) => server.close(resolveClose));
});

// --- Load the real app modules (same vm technique as the behavior tests) ---
const documentStub = { cookie: "" };

function load(relative, cache = new Map()) {
  const filename = resolve(root, relative);
  if (cache.has(filename)) return cache.get(filename);
  const compiled = { exports: {} };
  cache.set(filename, compiled.exports);
  const require = (name) => {
    if (name === "@supabase/supabase-js") return requireFromHere(name);
    if (name === "next/server") {
      return {
        NextResponse: {
          redirect: (url, status) => ({ kind: "redirect", url: String(url), status }),
          next: ({ request }) => ({ kind: "next", headers: request.headers }),
        },
      };
    }
    if (name.startsWith("@/")) return load(`${name.slice(2)}.ts`, cache);
    return load(resolve(dirname(filename), `${name}.ts`).slice(root.length), cache);
  };
  const js = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  runInNewContext(js, {
    exports: compiled.exports,
    module: compiled,
    require,
    process,
    Headers,
    crypto,
    document: documentStub,
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    fetch,
    URL,
    WebSocket: globalThis.WebSocket,
  });
  cache.set(filename, compiled.exports);
  return compiled.exports;
}

let app;
function loadApp() {
  if (!app) {
    const cache = new Map();
    const { supabase } = load("lib/supabase.ts", cache);
    const onboarding = load("lib/organizations/onboarding.ts", cache);
    const proxyModule = load("proxy.ts", cache);
    app = { supabase, onboarding, proxyModule };
  }
  return app;
}

function rootRequest(cookieValue) {
  return {
    nextUrl: {
      pathname: "/",
      clone: () => new URL("https://os.basoul.net/"),
    },
    cookies: {
      get: (name) =>
        name === "basoul.session" && cookieValue !== undefined
          ? { name, value: cookieValue }
          : undefined,
    },
    headers: new Headers(),
  };
}

const tick = () => new Promise((resolveTick) => setTimeout(resolveTick, 25));

test("signed-out visitor: no session, root gate sends them to /welcome", async () => {
  const { supabase, proxyModule } = loadApp();
  const { data } = await supabase.auth.getSession();
  assert.equal(data.session, null);
  const response = proxyModule.proxy(rootRequest(undefined));
  assert.equal(response.kind, "redirect");
  assert.equal(response.status, 307);
  assert.equal(new URL(response.url).pathname, "/welcome");
});

test("wrong password is rejected and grants no session or cookie", async () => {
  const { supabase } = loadApp();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: USERS.member.email,
    password: "wrong-password",
  });
  assert.ok(error, "expected an auth error");
  assert.match(error.message, /invalid login credentials/i);
  assert.equal(data.session, null);
  await tick();
  assert.ok(!documentStub.cookie.startsWith("basoul.session=1"));
});

test("member login reaches the dashboard: session, hint cookie, own organization", async () => {
  const { supabase, onboarding, proxyModule } = loadApp();
  requests.length = 0;

  // The exact call app/login/page.tsx makes on submit.
  const { data, error } = await supabase.auth.signInWithPassword({
    email: `  ${USERS.member.email}  `.trim(),
    password: USERS.member.password,
  });
  assert.equal(error, null);
  assert.equal(data.session.user.id, USERS.member.id);
  assert.equal(data.session.user.email, USERS.member.email);

  // lib/supabase.ts syncs the non-sensitive session-hint cookie.
  await tick();
  assert.ok(
    documentStub.cookie.startsWith("basoul.session=1"),
    `expected hint cookie, got: ${documentStub.cookie}`,
  );

  // app/onboarding/page.tsx: a member is sent to "/" (the dashboard).
  const access = await onboarding.resolveOrganizationAccess();
  assert.equal(access.kind, "member");
  assert.equal(access.organizationId, USERS.member.memberships[0].organization_id);
  assert.equal(access.role, "owner");

  // proxy.ts: with the hint cookie the root (dashboard) passes through.
  const response = proxyModule.proxy(rootRequest("1"));
  assert.equal(response.kind, "next");

  // The flow really went over HTTP to the auth + data endpoints.
  assert.ok(requests.includes("POST /auth/v1/token"));
  assert.ok(requests.includes("GET /rest/v1/organization_memberships"));

  await supabase.auth.signOut();
});

test("tenant isolation end to end: another user resolves only their own organization", async () => {
  const { supabase, onboarding } = loadApp();
  const { error } = await supabase.auth.signInWithPassword({
    email: USERS.outsider.email,
    password: USERS.outsider.password,
  });
  assert.equal(error, null);
  const access = await onboarding.resolveOrganizationAccess();
  assert.equal(access.kind, "member");
  assert.equal(access.organizationId, USERS.outsider.memberships[0].organization_id);
  assert.notEqual(access.organizationId, USERS.member.memberships[0].organization_id);
  await supabase.auth.signOut();
});

test("user without an organization lands in onboarding, not the dashboard", async () => {
  const { supabase, onboarding } = loadApp();
  const { error } = await supabase.auth.signInWithPassword({
    email: USERS.noOrg.email,
    password: USERS.noOrg.password,
  });
  assert.equal(error, null);
  const access = await onboarding.resolveOrganizationAccess();
  assert.deepEqual(JSON.parse(JSON.stringify(access)), { kind: "onboarding" });
  await supabase.auth.signOut();
});

test("sign-out clears the session and the hint cookie; root gate closes again", async () => {
  const { supabase, proxyModule } = loadApp();
  const { error } = await supabase.auth.signInWithPassword({
    email: USERS.member.email,
    password: USERS.member.password,
  });
  assert.equal(error, null);
  await tick();
  assert.ok(documentStub.cookie.startsWith("basoul.session=1"));

  await supabase.auth.signOut();
  await tick();
  const { data } = await supabase.auth.getSession();
  assert.equal(data.session, null);
  assert.ok(
    documentStub.cookie.startsWith("basoul.session=;"),
    `expected cleared cookie, got: ${documentStub.cookie}`,
  );
  const response = proxyModule.proxy(rootRequest(undefined));
  assert.equal(response.kind, "redirect");
  assert.equal(new URL(response.url).pathname, "/welcome");
});
