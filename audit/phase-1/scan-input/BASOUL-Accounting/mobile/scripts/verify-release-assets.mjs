import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";

const assetPath = resolve(process.cwd(), "assets/BASOUL_App_Icon_1024.png");
const expectedBytes = 303016;
const expectedSha256 = "8e02fee509d0aebc42d5f0f6f27802fbb9f491c076631bc87bc694639dbfd50d";

try {
  const fileStat = await stat(assetPath);
  if (fileStat.size !== expectedBytes) {
    throw new Error(`Approved BASOUL icon byte-size mismatch: expected ${expectedBytes}, got ${fileStat.size}`);
  }

  const data = await readFile(assetPath);
  const sha256 = createHash("sha256").update(data).digest("hex");
  if (sha256 !== expectedSha256) {
    throw new Error(`Approved BASOUL icon SHA-256 mismatch: expected ${expectedSha256}, got ${sha256}`);
  }

  console.log("Approved BASOUL 1024 app icon integrity: PASS");
} catch (error) {
  console.error("Approved BASOUL 1024 app icon integrity: FAIL");
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
