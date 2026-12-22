import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";

// Behavioral (executed, not regex) tests for two critical web paths that were
// previously guarded only by source-pattern assertions:
//   1. Root redirect gate in proxy.ts — signed-out visitors land on /welcome,
//      signed-in visitors (session-hint cookie exactly "1") pass through.
//   2. Tenant organization header parsing in lib/organizations/context.ts —
//      only a well-formed UUID is accepted as a requested organization.
// No network, no Supabase, no production environment: next/server is stubbed
// and the real TypeScript modules are transpiled and executed in a vm realm,
// the same technique as account-trust-behavior.test.mjs.

const root = fileURLToPath(new URL("../", import.meta.url));

function load(relative, stubs = {}, cache = new Map()) {
  const filename = resolve(root, relative);
  if (cache.has(filename)) return cache.get(filename);
  const compiled = { exports: {} };
  cache.set(filename, compiled.exports);
  const require = (name) => {
    if (name in stubs) return stubs[name];
    if (name.startsWith("@/")) return load(`${name.slice(2)}.ts`, stubs, cache);
    return load(resolve(dirname(filename), `${name}.ts`).slice(root.length), stubs, cache);
  };
  const js = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  runInNewContext(js, { exports: compiled.exports, module: compiled, require, process, Headers, crypto });
  cache.set(filename, compiled.exports);
  return compiled.exports;
}

const nextServerStub = {
  NextResponse: {
    redirect: (url, status) => ({ kind: "redirect", url: String(url), status }),
    next: ({ request }) => ({ kind: "next", headers: request.headers }),
  },
};

const proxyModule = load("proxy.ts", { "next/server": nextServerStub });
const organizationContext = load("lib/organizations/context.ts");

function fakeRequest({ pathname = "/", cookie, headers = {} } = {}) {
  return {
    nextUrl: {
      pathname,
      clone() {
        return new URL(`https://os.basoul.net${pathname}`);
      },
    },
    cookies: {
      get: (name) =>
        name === proxyModule.SESSION_HINT_COOKIE && cookie !== undefined
          ? { name, value: cookie }
          : undefined,
    },
    headers: new Headers(headers),
  };
}

test("signed-out root request redirects 307 to /welcome", () => {
  const response = proxyModule.proxy(fakeRequest());
  assert.equal(response.kind, "redirect");
  assert.equal(response.status, 307);
  assert.equal(new URL(response.url).pathname, "/welcome");
});

test("session hint must be exactly \"1\" — any other value still redirects", () => {
  for (const cookie of ["", "0", "true", "1 ", "eyJhbGciOiJIUzI1NiJ9.fake.token"]) {
    const response = proxyModule.proxy(fakeRequest({ cookie }));
    assert.equal(response.kind, "redirect", `cookie ${JSON.stringify(cookie)} must not pass the gate`);
    assert.equal(new URL(response.url).pathname, "/welcome");
  }
});

test("signed-in root request passes through without redirect", () => {
  const response = proxyModule.proxy(fakeRequest({ cookie: "1" }));
  assert.equal(response.kind, "next");
});

test("non-root paths are never redirected by the root gate", () => {
  for (const pathname of ["/welcome", "/login", "/signup", "/api/platform/projects"]) {
    const response = proxyModule.proxy(fakeRequest({ pathname }));
    assert.equal(response.kind, "next", `${pathname} must pass through signed-out`);
  }
});

test("proxy matcher covers root and API namespaces only, not public pages", () => {
  const { matcher } = proxyModule.config;
  assert.ok(matcher.includes("/"));
  for (const publicPath of ["/welcome", "/login", "/signup"]) {
    assert.ok(!matcher.includes(publicPath), `${publicPath} must stay outside the proxy matcher`);
  }
});

test("proxy forwards organization header and preserves an existing request id", () => {
  const organization = "123e4567-e89b-12d3-a456-426614174000";
  const response = proxyModule.proxy(
    fakeRequest({
      pathname: "/api/workspace/projects",
      cookie: "1",
      headers: {
        [organizationContext.ORGANIZATION_HEADER]: organization,
        "x-yosseuf-request-id": "req-fixed-1",
      },
    }),
  );
  assert.equal(response.kind, "next");
  assert.equal(response.headers.get(organizationContext.ORGANIZATION_HEADER), organization);
  assert.equal(response.headers.get("x-yosseuf-request-id"), "req-fixed-1");
});

test("proxy generates a request id when none is supplied", () => {
  const response = proxyModule.proxy(fakeRequest({ pathname: "/api/platform/projects", cookie: "1" }));
  assert.equal(response.kind, "next");
  assert.match(
    response.headers.get("x-yosseuf-request-id"),
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  );
  assert.equal(response.headers.get(organizationContext.ORGANIZATION_HEADER), null);
});

test("requestedOrganization accepts only a well-formed UUID", () => {
  const header = organizationContext.ORGANIZATION_HEADER;
  const valid = "123E4567-E89B-12D3-A456-426614174000";
  assert.equal(organizationContext.requestedOrganization(new Headers({ [header]: valid })), valid);
  assert.equal(
    organizationContext.requestedOrganization(new Headers({ [header]: `  ${valid}  ` })),
    valid,
    "surrounding whitespace is trimmed",
  );
  for (const invalid of ["", "org-1", "123e4567e89b12d3a456426614174000", `${valid}extra`, "'; drop table organizations; --"]) {
    assert.equal(
      organizationContext.requestedOrganization(new Headers({ [header]: invalid })),
      undefined,
      `${JSON.stringify(invalid)} must not be accepted as an organization`,
    );
  }
  assert.equal(organizationContext.requestedOrganization(new Headers()), undefined);
});
