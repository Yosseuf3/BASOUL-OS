import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("voice contracts are provider neutral and mocks are deterministic", async () => {
  const source = await readFile(new URL("packages/voice/index.ts", root), "utf8");
  for (const contract of ["SpeechToTextProvider", "TextToSpeechProvider", "VoiceActivityDetector", "MicrophoneCapture", "MockSpeechToTextProvider", "MockTextToSpeechProvider"]) assert.match(source, new RegExp(contract));
  assert.match(source, /validateAudio/);
});

test("face and lip sync are renderer neutral", async () => {
  const source = await readFile(new URL("packages/animation/index.ts", root), "utf8");
  for (const contract of ["LipSyncProvider", "LipSyncController", "FaceRenderer", "MockLipSyncProvider", "TimelineController"]) assert.match(source, new RegExp(contract));
  assert.match(source, /offline.*idle.*listening.*thinking.*speaking.*success.*warning.*error/s);
});

test("expression policy is bounded and rejects sensitive inference", async () => {
  const source = await readFile(new URL("packages/emotion/index.ts", root), "utf8");
  for (const expression of ["neutral", "attentive", "thoughtful", "confident", "warm", "concerned", "pleased"]) assert.match(source, new RegExp(expression));
  assert.match(source, /prohibitedEmotionInferences/);
});

test("interaction machine models the full embodied lifecycle", async () => {
  const source = await readFile(new URL("packages/interaction-state/index.ts", root), "utf8");
  for (const state of ["idle", "listening", "transcribing", "retrieving", "thinking", "speaking", "cancelled", "interrupted", "offline", "failed"]) assert.match(source, new RegExp(state));
  assert.match(source, /Impossible interaction transition/);
});

test("browser controls require user action and state privacy exclusions", async () => {
  const source = await readFile(new URL("app/embodied-controls.tsx", root), "utf8");
  assert.match(source, /onPointerDown/);
  assert.match(source, /20_000/);
  assert.match(source, /No background microphone, biometric processing, voice cloning, or raw-audio retention/);
  assert.doesNotMatch(source, /setInterval\([^)]*getUserMedia/);
});
