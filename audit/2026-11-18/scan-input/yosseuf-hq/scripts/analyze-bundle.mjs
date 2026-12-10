import { readdir, stat } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(".next/static");
const files = [];
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(target);
    else if (/\.(?:js|css)$/.test(entry.name)) files.push({ file: path.relative(root, target), bytes: (await stat(target)).size });
  }
}

await walk(root);
files.sort((a, b) => b.bytes - a.bytes);
const total = files.reduce((sum, asset) => sum + asset.bytes, 0);
const limit = 2 * 1024 * 1024;
console.log(`Bundle analysis: ${files.length} JS/CSS assets, ${(total / 1024).toFixed(1)} KiB total.`);
for (const asset of files.slice(0, 8)) console.log(`- ${(asset.bytes / 1024).toFixed(1)} KiB ${asset.file}`);
if (total > limit) {
  console.error(`Static bundle exceeds the ${(limit / 1024 / 1024).toFixed(0)} MiB quality budget.`);
  process.exit(1);
}
