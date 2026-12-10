import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");

test("production uses only the native Next.js runtime", async () => {
  const pkg = JSON.parse(await read("package.json"));
  assert.equal(pkg.version, "1.0.1");
  for (const dependency of ["vinext", "vite", "wrangler", "@cloudflare/vite-plugin", "drizzle-orm", "drizzle-kit"]) {
    assert.equal(pkg.dependencies?.[dependency] ?? pkg.devDependencies?.[dependency], undefined);
  }
  for (const path of ["vite.config.ts", "worker/index.ts", ".openai/hosting.json", "drizzle.config.ts"]) {
    await assert.rejects(access(new URL(path, root)));
  }
});

test("Vercel runs the audited Next.js production build", async () => {
  const vercel = JSON.parse(await read("vercel.json"));
  assert.equal(vercel.framework, "nextjs");
  assert.equal(vercel.installCommand, "npm ci");
  assert.equal(vercel.buildCommand, "npm run build");
});

test("health route is dynamic, Node.js, versioned, and configuration-safe", async () => {
  const health = await read("app/api/health/route.ts");
  assert.match(health, /runtime = "nodejs"/);
  assert.match(health, /dynamic = "force-dynamic"/);
  assert.match(health, /version: PRODUCTION_RELEASE/);
  assert.match(health, /featureFreeze: true/);
  assert.match(health, /status: operational \? 200 : 503/);
  assert.doesNotMatch(health, /OPENAI_API_KEY[^\n]*process\.env\.OPENAI_API_KEY/);
});
