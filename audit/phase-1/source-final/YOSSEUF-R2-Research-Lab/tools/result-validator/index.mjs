import { readFile, readdir } from "node:fs/promises";

const root = new URL("../../", import.meta.url);
const lifecycleFolders = ["active", "completed", "paused", "rejected", "promoted"];
const statuses = new Set(["designed", "approved", "active", "paused", "completed", "rejected", "promoted"]);
const privacyClasses = new Set(["public-synthetic", "sanitized", "confidential", "prohibited"]);
const safetyClasses = new Set(["low", "moderate", "high"]);
const decisions = new Set(["continue", "revise", "pause", "reject", "archive", "promote candidate"]);

async function json(relative) {
  try { return JSON.parse(await readFile(new URL(relative, root), "utf8")); }
  catch (error) { throw new Error(`${relative}: invalid JSON (${error.message})`); }
}

function assert(condition, message) { if (!condition) throw new Error(message); }
function nonEmptyArray(value) { return Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === "string" && item.trim()); }

const manifests = [];
for (const folder of lifecycleFolders) {
  const directory = new URL(`experiments/${folder}/`, root);
  const files = (await readdir(directory)).filter((name) => name.endsWith(".json"));
  for (const file of files) manifests.push({ folder, file, data: await json(`experiments/${folder}/${file}`) });
}

const ids = new Set();
for (const { folder, file, data: m } of manifests) {
  const at = `${folder}/${file}`;
  assert(m.schemaVersion === "1.0", `${at}: unsupported schemaVersion`);
  assert(/^R2-[A-Z]+-\d{3}$/.test(m.id), `${at}: invalid experiment ID`);
  assert(file === `${m.id}.json`, `${at}: filename must match ID`);
  assert(!ids.has(m.id), `${at}: duplicate experiment ID`); ids.add(m.id);
  for (const key of ["title", "owner", "track", "hypothesis", "baseline"]) assert(typeof m[key] === "string" && m[key].trim(), `${at}: ${key} must be non-empty`);
  for (const key of ["variables", "successCriteria", "failureCriteria", "datasets", "providers", "models", "limitations"]) assert(nonEmptyArray(m[key]), `${at}: ${key} must be a non-empty string array`);
  assert(Array.isArray(m.findings), `${at}: findings must be an array`);
  assert(statuses.has(m.status), `${at}: invalid status`);
  assert(privacyClasses.has(m.privacyClassification), `${at}: invalid privacy classification`);
  assert(safetyClasses.has(m.safetyClassification), `${at}: invalid safety classification`);
  assert(m.privacyClassification !== "prohibited", `${at}: prohibited data cannot be configured`);
  assert(Number.isFinite(m.budget?.maxCostUsd) && m.budget.maxCostUsd === 0, `${at}: default cost must be zero`);
  assert(Number.isInteger(m.budget?.maxRuns) && m.budget.maxRuns > 0, `${at}: maxRuns must be positive`);
  assert(Number.isInteger(m.budget?.maxTokens) && m.budget.maxTokens > 0, `${at}: maxTokens must be positive`);
  assert(Number.isInteger(m.budget?.timeoutMs) && m.budget.timeoutMs > 0, `${at}: timeoutMs must be positive`);
  assert(m.providers.every((provider) => provider === "mock"), `${at}: live provider configured`);
  assert(Number.isInteger(m.reproducibility?.seed), `${at}: deterministic seed required`);
  assert(m.reproducibility?.command === `npm run experiment -- ${m.id} --dry-run`, `${at}: reproducibility command must be canonical`);
  assert(m.finalDecision === null || decisions.has(m.finalDecision), `${at}: invalid final decision`);
  if (["completed", "rejected", "promoted"].includes(folder)) assert(m.finalDecision !== null && m.findings.length > 0, `${at}: terminal experiments require findings and decision`);
  if (folder === "promoted") assert(m.finalDecision === "promote candidate", `${at}: promoted folder requires promote candidate decision`);
}

const registry = await json("registry/experiments.json");
const hypotheses = await json("registry/hypotheses.json");
const tracks = await json("registry/tracks.json");
const promotions = await json("registry/promotions.json");
const findings = await json("registry/findings.json");
assert(Array.isArray(registry) && registry.length === manifests.length, "registry experiment count must match manifests");
assert(new Set(registry.map((item) => item.id)).size === registry.length, "registry experiment IDs must be unique");
for (const item of registry) {
  assert(ids.has(item.id), `registry references missing ${item.id}`);
  assert(/^\d{4}-\d{2}-\d{2}$/.test(item.lastUpdated), `${item.id}: lastUpdated must be YYYY-MM-DD`);
  assert(["not-ready", "review-required", "ready"].includes(item.promotionReadiness), `${item.id}: invalid promotion readiness`);
  if (item.promotionReadiness === "ready") assert(item.evidence.length > 0 && item.relatedR1Version, `${item.id}: ready promotion requires evidence and R1 target`);
}
assert(Array.isArray(tracks) && tracks.length === 8 && new Set(tracks.map((item) => item.id)).size === 8, "exactly eight unique research tracks are required");
assert(Array.isArray(hypotheses) && hypotheses.every((item) => ids.has(item.experimentId)), "hypotheses must reference valid experiments");
assert(Array.isArray(findings) && Array.isArray(promotions), "findings and promotions registries must be arrays");

console.log(`Validated ${manifests.length} manifests, ${registry.length} registry records, ${hypotheses.length} hypotheses, and ${tracks.length} tracks.`);
