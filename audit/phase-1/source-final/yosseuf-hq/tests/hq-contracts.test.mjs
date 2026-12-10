import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
const readManifest = async () => JSON.parse(await readFile(new URL("../manifest/ecosystem.json", import.meta.url)));

test("repository consolidation release identity is explicit", async () => {
  const manifest = await readManifest();
  assert.equal(manifest.ecosystemVersion, "basoul-consolidation-complete-2026-08-30");
  assert.equal(manifest.releaseTag, "repository-consolidation-2026-08-30");
  assert.equal(manifest.productionStatus, "consolidation-complete");
  assert.equal(manifest.milestone.progress, 100);
});

test("legacy Platform is archived and its deployment is retired", async () => {
  const manifest = await readManifest();
  const platform = manifest.repositories.find(({ id }) => id === "legacy-platform");
  assert.equal(platform.repository, "Yosseuf3/YOSSEUF-Platform");
  assert.equal(platform.lifecycle, "archived");
  assert.equal(platform.productionStatus, "retired");
  assert.match(platform.deploymentTarget, /legacy Vercel project deleted/);
  assert.match(platform.authority, /none/);
  assert.ok(platform.evidenceReferences.includes("github:repository:archived=true"));
  assert.ok(platform.evidenceReferences.includes("vercel:project:prj_FKeW0nTkU8hHJgqUG21QWgDSS7kt:404-not-found"));
});

test("dashboard renders every command-center domain", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  for (const section of ["ecosystem", "architecture", "quality", "releases", "decisions", "risks", "roadmap"]) assert.match(source, new RegExp(`id=\\"${section}\\"`));
  assert.match(source, /UNRESOLVED RECORDS/);
  assert.match(source, /Authority:/);
});

test("registry contains ten unique verified historical records with six current repositories", async () => {
  const manifest = await readManifest();
  assert.equal(manifest.repositories.length, 10);
  assert.equal(new Set(manifest.repositories.map(({ id }) => id)).size, 10);
  const current = manifest.repositories.filter(({ lifecycle }) => lifecycle === "active" || lifecycle === "experimental");
  assert.equal(current.length, 6);
  assert.equal(manifest.repositories.filter(({ lifecycle }) => lifecycle === "archived").length, 4);
});

test("PMO authority is internal to HQ and the former PMO repository is archived", async () => {
  const manifest = await readManifest();
  const hq = manifest.repositories.find(({ id }) => id === "basoul-hq");
  const pmo = manifest.repositories.find(({ id }) => id === "legacy-pmo");
  assert.match(hq.authority, /PMO execution records/);
  assert.equal(pmo.repository, "Yosseuf3/YOSSEUF-Program-Management");
  assert.equal(pmo.lifecycle, "archived");
  assert.equal(pmo.productionStatus, "archived");
  assert.equal(pmo.deploymentTarget, "none");
  assert.match(pmo.authority, /current PMO authority is internal to BASOUL HQ/);
  assert.deepEqual(pmo.dependencies, []);
});

test("historical repositories remain archived and non-authoritative", async () => {
  const manifest = await readManifest();
  for (const id of ["legacy-platform", "legacy-pmo", "legacy-os-v1", "legacy-ai-core"]) {
    const record = manifest.repositories.find((repository) => repository.id === id);
    assert.equal(record.lifecycle, "archived");
    assert.match(record.authority, /none/);
    assert.equal(record.riskState, "low");
  }
  const ai = manifest.repositories.find(({ id }) => id === "legacy-ai-core");
  assert.equal(ai.productionStatus, "archived");
  assert.equal(ai.roadmapState, "retained-history");
  const legacyOs = manifest.repositories.find(({ id }) => id === "legacy-os-v1");
  assert.equal(legacyOs.deploymentTarget, "historical only");
  assert.deepEqual(legacyOs.consumers, []);
});

test("all Platform 2.0 ADRs remain proposed", async () => {
  const files = (await readdir(new URL("../architecture/decisions/", import.meta.url))).filter((file) => file.startsWith("ADR-P20-"));
  assert.equal(files.length, 10);
  for (const file of files) assert.match(await readFile(new URL(`../architecture/decisions/${file}`, import.meta.url), "utf8"), /Status: proposed/);
});
