import { access, readFile, readdir } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const required = ["architecture", "engineering", "governance", "operations", "roadmap", "releases", "standards"];
const failures = [];
for (const file of ["VISION.md", "MISSION.md", "ECOSYSTEM.md", "PRODUCTS.md"]) {
  try { await access(new URL(`../docs/${file}`, import.meta.url)); } catch { failures.push(`missing docs/${file}`); }
}
for (const file of ["ARCHITECTURE.md", "ATLAS.md"]) {
  try { await access(new URL(`../architecture/${file}`, import.meta.url)); } catch { failures.push(`missing architecture/${file}`); }
}
for (const file of ["ECOSYSTEM_v1.0.0.md", "VERSION_MATRIX.md", "LAUNCH_REPORT.md", "MIGRATION_SUMMARY.md"]) {
  try { await access(new URL(`../releases/${file}`, import.meta.url)); } catch { failures.push(`missing releases/${file}`); }
}
for (const directory of required) {
  const url = new URL(`../docs/${directory}/README.md`, import.meta.url);
  try { await access(url); } catch { failures.push(`missing docs/${directory}/README.md`); }
}
const adrFiles = (await readdir(new URL("../architecture/decisions/", import.meta.url))).filter((file) => /^\d{4}.*\.md$/.test(file) && file !== "0000-template.md");
for (const file of adrFiles) {
  const source = await readFile(new URL(`../architecture/decisions/${file}`, import.meta.url), "utf8");
  const status = source.match(/- Status:\s*(\w+)/i)?.[1]?.toLowerCase();
  if (!status || !["proposed", "accepted", "superseded", "deprecated"].includes(status)) failures.push(`${file}: invalid ADR status`);
}
const rootMarkdown = (await readdir(root)).filter((file) => file.endsWith(".md"));
const allowedRoot = new Set(["README.md", "CONTRIBUTING.md", "GOVERNANCE.md", "SECURITY.md", "COPYRIGHT.md"]);
for (const file of rootMarkdown) if (!allowedRoot.has(file)) failures.push(`unexpected root documentation: ${file}`);
if (failures.length) { console.error(failures.map((failure) => `- ${failure}`).join("\n")); process.exit(1); }
console.log(`Documentation valid: ecosystem canon, architecture atlas, release center, ${required.length} centers, ${adrFiles.length} ADRs, legal copyright record, no duplicated root records.`);
