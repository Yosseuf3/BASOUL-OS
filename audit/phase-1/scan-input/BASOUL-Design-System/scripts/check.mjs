import { access, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const packages = ["tokens", "css", "themes", "motion", "icons", "tailwind", "config", "components"];
const required = ["README.md", "CHANGELOG.md", "LICENSE", "docs/foundations/accessibility.md", "docs/foundations/theming.md", "docs/migration/from-yosseuf-os.md"];
for (const item of required) await access(path.join(root, item));
for (const name of packages) {
  const pkg = JSON.parse(await readFile(path.join(root, "packages", name, "package.json"), "utf8"));
  if (pkg.version !== "1.0.0") throw new Error(`${name} is not at 1.0.0`);
}
console.log(`Foundation manifest valid: ${packages.length} packages and ${required.length} required documents.`);
