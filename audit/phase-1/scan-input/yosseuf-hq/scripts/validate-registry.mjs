import { readFile } from "node:fs/promises";

const manifest = JSON.parse(await readFile(new URL("../manifest/ecosystem.json", import.meta.url), "utf8"));
const failures = [];
const requiredIds = [
  "basoul-os",
  "basoul-ai",
  "basoul-accounting",
  "design-system",
  "basoul-hq",
  "basoul-labs-r2",
  "legacy-platform",
  "legacy-pmo",
  "legacy-os-v1",
  "legacy-ai-core",
];
const fields = ["id", "name", "repository", "owner", "lifecycle", "currentVersion", "releaseChannel", "productionStatus", "deploymentTarget", "dependencies", "consumers", "documentation", "authority", "roadmapState", "riskState", "ciState", "lastVerified", "evidenceReferences"];
const lifecycle = new Set(["active", "experimental", "incomplete", "legacy", "planned", "deprecated", "archived", "unknown"]);
const ids = new Set();

for (const record of manifest.repositories ?? []) {
  for (const field of fields) if (!(field in record)) failures.push(`${record.id ?? "unknown"}: missing ${field}`);
  if (ids.has(record.id)) failures.push(`duplicate id: ${record.id}`);
  ids.add(record.id);
  if (!record.owner) failures.push(`${record.id}: missing owner`);
  if (!lifecycle.has(record.lifecycle)) failures.push(`${record.id}: invalid lifecycle ${record.lifecycle}`);
  if (!record.currentVersion) failures.push(`${record.id}: missing version`);
  if (!record.authority) failures.push(`${record.id}: missing authority`);
  if (!Array.isArray(record.evidenceReferences) || record.evidenceReferences.length === 0) failures.push(`${record.id}: missing evidence`);
  if (record.repository !== "unknown" && !/^Yosseuf3\/[A-Za-z0-9._-]+$/.test(record.repository)) failures.push(`${record.id}: unresolved repository reference`);
  if (record.lifecycle === "active" && record.repository === "unknown") failures.push(`${record.id}: active lifecycle cannot have unknown repository`);
  if (record.lifecycle === "archived" && record.productionStatus === "production") failures.push(`${record.id}: invalid archived -> production transition`);
}
for (const id of requiredIds) if (!ids.has(id)) failures.push(`required record missing: ${id}`);
for (const record of manifest.repositories ?? []) for (const dependency of record.dependencies ?? []) if (!ids.has(dependency)) failures.push(`${record.id}: invalid dependency ${dependency}`);

const graph = new Map((manifest.repositories ?? []).map((record) => [record.id, record.dependencies ?? []]));
const visiting = new Set(); const visited = new Set();
function visit(id, path = []) { if (visiting.has(id)) { failures.push(`circular dependency: ${[...path, id].join(" -> ")}`); return; } if (visited.has(id)) return; visiting.add(id); for (const dependency of graph.get(id) ?? []) visit(dependency, [...path, id]); visiting.delete(id); visited.add(id); }
for (const id of graph.keys()) visit(id);

const releaseTags = new Set((manifest.releases ?? []).map((release) => release.tag));
if (!releaseTags.has(manifest.releaseTag)) failures.push("release mismatch: manifest tag missing from release ledger");
if (failures.length) { console.error(failures.map((failure) => `- ${failure}`).join("\n")); process.exit(1); }
console.log(`Registry valid: ${ids.size} records; dependencies acyclic; unknowns explicit; evidence present.`);
