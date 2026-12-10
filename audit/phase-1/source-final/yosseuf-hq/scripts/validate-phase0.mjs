import { readdir, readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const failures = [];
const required = ["governance/data-ownership.json", "schemas/data-ownership.schema.json", "schemas/document-metadata.schema.json", "governance/ci-baseline.json", "schemas/ci-baseline.schema.json"];
for (const path of required) { try { JSON.parse(await readFile(new URL(path, root), "utf8")); } catch (error) { failures.push(`${path}: invalid or missing JSON (${error.message})`); } }

const ownership = JSON.parse(await readFile(new URL("governance/data-ownership.json", root)));
const ownershipFields = ["domain", "authority", "writeBoundary", "readBoundary", "replicas", "caches", "retention", "conflictResolution", "securityOwner", "operationalOwner"];
if (ownership.domains?.length < 14) failures.push("data ownership: fewer than 14 required domains");
for (const domain of ownership.domains ?? []) for (const field of ownershipFields) if (!(field in domain)) failures.push(`data ownership ${domain.domain}: missing ${field}`);

const documentFields = ["id", "title", "owner", "product", "lifecycle", "version", "language", "authority", "status", "lastReviewed", "source", "repository", "release", "security", "privacy", "operations", "supersedes", "relationships"];
const examples = await readdir(new URL("governance/examples/document-metadata/", root));
if (examples.length !== 6) failures.push(`document metadata: expected 6 examples, found ${examples.length}`);
for (const file of examples) { const value = JSON.parse(await readFile(new URL(`governance/examples/document-metadata/${file}`, root))); for (const field of documentFields) if (!(field in value)) failures.push(`${file}: missing ${field}`); }

const baseline = JSON.parse(await readFile(new URL("governance/ci-baseline.json", root)));
for (const gate of ["install", "lint", "typecheck", "unit-tests", "production-build", "dependency-audit", "secret-scan", "documentation-metadata", "accessibility", "rtl"]) if (!baseline.gates?.some((item) => item.id === gate)) failures.push(`CI baseline: missing ${gate}`);

const adrs = (await readdir(new URL("architecture/decisions/", root))).filter((name) => name.startsWith("ADR-P20-"));
if (adrs.length !== 10) failures.push(`ADR count: expected 10, found ${adrs.length}`);
for (const file of adrs) { const text = await readFile(new URL(`architecture/decisions/${file}`, root), "utf8"); for (const section of ["Status: proposed", "## Context", "## Decision", "## Alternatives", "## Consequences", "## Security impact", "## Privacy impact", "## Migration impact", "## Rollback", "Owner:", "Review date:", "Approval record:"]) if (!text.includes(section)) failures.push(`${file}: missing ${section}`); }

if (failures.length) { console.error(failures.map((failure) => `- ${failure}`).join("\n")); process.exit(1); }
console.log("Phase 0 governance valid: ownership, metadata, CI baseline, examples and 10 proposed ADRs.");
