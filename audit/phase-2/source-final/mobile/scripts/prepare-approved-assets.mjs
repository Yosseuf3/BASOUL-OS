import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const sourceCommit = "867c50bd26d7fec1b9932a7eb8018a0210c149ab";
const sourcePath = "brand/basoul/assets/app-icons/BASOUL_App_Icon_1024.png";
const sourceUrl = `https://raw.githubusercontent.com/Yosseuf3/BASOUL-OS/${sourceCommit}/${sourcePath}`;
const outputPath = resolve(process.cwd(), "assets/BASOUL_App_Icon_1024.png");
const expectedBytes = 303016;
const expectedSha256 = "8e02fee509d0aebc42d5f0f6f27802fbb9f491c076631bc87bc694639dbfd50d";

const response = await fetch(sourceUrl, { redirect: "follow" });
if (!response.ok) {
  throw new Error(`Unable to fetch approved BASOUL app icon: HTTP ${response.status}`);
}

const data = Buffer.from(await response.arrayBuffer());
if (data.length !== expectedBytes) {
  throw new Error(`Approved BASOUL icon byte-size mismatch: expected ${expectedBytes}, got ${data.length}`);
}

const sha256 = createHash("sha256").update(data).digest("hex");
if (sha256 !== expectedSha256) {
  throw new Error(`Approved BASOUL icon SHA-256 mismatch: expected ${expectedSha256}, got ${sha256}`);
}

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, data);
console.log(`Approved BASOUL app icon synced: ${outputPath}`);
console.log(`Source commit: ${sourceCommit}`);
console.log(`SHA-256: ${sha256}`);
