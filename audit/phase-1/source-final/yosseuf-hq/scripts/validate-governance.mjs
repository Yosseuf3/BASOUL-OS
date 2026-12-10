import { readFile } from "node:fs/promises";

const failures = [];
const required = {
  "CONTRIBUTING.md": ["pull request", "test"],
  "GOVERNANCE.md": ["Decision rights", "Required reviews", "Record lifecycle"],
  "SECURITY.md": ["report", "vulnerabil"],
  ".github/CODEOWNERS": ["/manifest/", "/architecture/", "/releases/", "/roadmap/", "/standards/"],
  "standards/ENGINEERING.md": ["Definition of done"],
  "standards/SECURITY.md": ["Security"],
  "standards/DOCUMENTATION.md": ["Documentation"],
  "releases/RELEASE_PROCESS.md": ["release"]
};

for (const [file, markers] of Object.entries(required)) {
  let source = "";
  try { source = await readFile(new URL(`../${file}`, import.meta.url), "utf8"); }
  catch { failures.push(`missing governance record: ${file}`); continue; }
  for (const marker of markers) if (!source.toLowerCase().includes(marker.toLowerCase())) failures.push(`${file}: missing governance marker ${marker}`);
}
if (failures.length) { console.error(failures.map((failure) => `- ${failure}`).join("\n")); process.exit(1); }
console.log(`Governance valid: ${Object.keys(required).length} authoritative records and protected ecosystem domains.`);
