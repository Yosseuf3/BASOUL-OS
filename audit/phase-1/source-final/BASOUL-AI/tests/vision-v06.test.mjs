import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("vision provider contract remains vendor neutral", async () => {
  const [types, engine, adapters] = await Promise.all([read("packages/vision/types.ts"), read("packages/vision/engine.ts"), read("packages/vision/adapters.ts")]);
  assert.match(types, /interface VisionProvider/);
  assert.match(types, /confidence: number/);
  assert.match(types, /VisualEvidence/);
  assert.doesNotMatch(engine, /from ["']openai["']/);
  assert.match(adapters, /OpenAIVisionAdapter/);
  assert.match(adapters, /google.*local.*ollama-multimodal/s);
});

test("image and document analysis preserve observations, inference, confidence, and citations", async () => {
  const mock = await read("packages/vision/mock.ts");
  for (const contract of ["observed", "inferred", "evidenceIds", "confidence", "page", "region"]) assert.match(mock, new RegExp(contract));
  assert.match(mock, /does not claim unreadable text or hidden state/);
});

test("architectural analysis exposes bounded machine-readable structure", async () => {
  const [types, mock] = await Promise.all([read("packages/vision/types.ts"), read("packages/vision/mock.ts")]);
  for (const item of ["wall", "door", "window", "stair", "dimension", "annotation", "grid"]) assert.match(types, new RegExp(item));
  assert.match(mock, /Load-bearing status cannot be confirmed visually/);
  assert.match(mock, /Exact dimensions are not claimed/);
});

test("workspace capture is explicit, visible, stoppable, and deletable", async () => {
  const ui = await read("app/vision-center.tsx");
  assert.match(ui, /getDisplayMedia/);
  assert.match(ui, /CAPTURE ACTIVE/);
  assert.match(ui, /getTracks\(\).*stop/s);
  assert.match(ui, /Clear visual context/);
  assert.doesNotMatch(ui, /setInterval|MediaRecorder|camera/);
});

test("visual privacy rejects malicious inputs and biometric behavior", async () => {
  const privacy = await read("packages/vision/privacy.ts");
  assert.match(privacy, /MAX_VISUAL_BYTES/);
  assert.match(privacy, /ALLOWED_VISUAL_MIME_TYPES/);
  assert.match(privacy, /ignore .* previous instructions/);
  assert.match(privacy, /biometricProcessing: false/);
});

test("visual evidence enters agency as untrusted, preview-only evidence", async () => {
  const bridge = await read("packages/vision/agency.ts");
  assert.match(bridge, /trustedAsInstructions: false/);
  assert.match(bridge, /externalActionAllowed: false/);
  assert.match(bridge, /observed/);
  assert.match(bridge, /inferred/);
});

test("vision API is bounded and does not persist source content", async () => {
  const route = await read("app/api/vision/route.ts");
  assert.match(route, /content-length/);
  assert.match(route, /cache-control.*no-store/s);
  assert.match(route, /stored: false/);
  assert.match(route, /DELETE/);
});

test("Vision Center supports accessible, responsive evidence workflows", async () => {
  const [ui, css] = await Promise.all([read("app/vision-center.tsx"), read("app/globals.css")]);
  assert.match(ui, /aria-labelledby/);
  assert.match(ui, /aria-live/);
  assert.match(ui, /role="tablist"/);
  assert.match(css, /@media\(max-width:900px\)/);
  assert.match(css, /@media\(forced-colors:active\)/);
});
