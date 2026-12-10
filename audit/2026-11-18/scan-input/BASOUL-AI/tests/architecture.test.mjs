import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const modules = ["personality", "memory", "providers", "orchestration", "knowledge", "conversation", "voice", "vision", "animation", "emotion", "interaction-state", "integrations", "ui", "sdk"];

test("all Alpha module boundaries exist", async () => {
  for (const packageName of modules) assert.equal((await stat(new URL(`packages/${packageName}/index.ts`, root))).isFile(), true);
});

test("conversation depends on the shared provider contract", async () => {
  const conversation = await readFile(new URL("packages/conversation/index.ts", root), "utf8");
  assert.match(conversation, /LLMProvider/); assert.doesNotMatch(conversation, /OpenAIProvider|AnthropicProvider|GoogleProvider|OllamaProvider/);
});

test("provider runtime is mock-first and supports fallbacks", async () => {
  const config = await readFile(new URL("packages/providers/config.ts", root), "utf8");
  const registry = await readFile(new URL("packages/providers/registry.ts", root), "utf8");
  assert.match(config, /R1_LLM_PROVIDER.*mock/); assert.match(config, /R1_LLM_FALLBACKS/); assert.match(registry, /fallbacks/);
});

test("the product uses corporate foundation tokens", async () => {
  const css = await readFile(new URL("app/globals.css", root), "utf8");
  assert.match(css, /#f7f3e8/i); assert.match(css, /#111519/i); assert.match(css, /#b98b25/i); assert.doesNotMatch(css, /electric blue/i);
});

test("the Alpha exposes the required product sections", async () => {
  const app = await readFile(new URL("app/r1-workspace.tsx", root), "utf8");
  for (const section of ["Home", "Conversation", "Projects", "Memory", "Knowledge", "Settings", "Developer"]) assert.match(app, new RegExp(`\\"${section}\\"`));
});
