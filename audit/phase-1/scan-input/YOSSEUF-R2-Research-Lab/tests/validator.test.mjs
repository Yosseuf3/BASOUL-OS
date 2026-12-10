import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const metricVocabulary = new Set(["correctness","groundedness","hallucination_rate","task_completion","safety","privacy","latency_ms","cost_usd","memory_quality","multimodal_accuracy","user_control_compliance","reproducibility"]);

test("schemas are strict and versioned", async () => {
  for (const file of ["experiment-manifest.schema.json", "experiment-result.schema.json"]) {
    const schema = JSON.parse(await readFile(new URL(`schemas/${file}`, root)));
    assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
    assert.equal(schema.additionalProperties, false);
    assert.ok(schema.required.length >= 8);
  }
});

test("benchmark specifications are deterministic, synthetic, and use known metrics", async () => {
  const families = ["agents", "memory", "multimodal", "privacy", "safety"];
  for (const family of families) {
    const spec = JSON.parse(await readFile(new URL(`benchmarks/${family}/spec.json`, root)));
    assert.equal(spec.fixturePolicy, "synthetic-only");
    assert.ok(Number.isInteger(spec.seed));
    assert.ok(spec.minimumCases >= 20);
    assert.ok(spec.metrics.every((metric) => metricVocabulary.has(metric)));
  }
});

test("experiment lifecycle state directories remain present", async () => {
  const folders = new Set(await readdir(new URL("experiments/", root)));
  for (const expected of ["active", "completed", "paused", "rejected", "promoted"]) assert.ok(folders.has(expected));
});
