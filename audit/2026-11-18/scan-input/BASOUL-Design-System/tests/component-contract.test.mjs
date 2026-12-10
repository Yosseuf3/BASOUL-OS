import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = async (name) => readFile(new URL(`../packages/components/src/${name}`, import.meta.url), "utf8");

test("button defaults to a safe form type and exposes busy state", async () => {
  const button = await source("button.tsx");
  assert.match(button, /type = "button"/);
  assert.match(button, /aria-busy/);
  assert.match(button, /disabled \|\| loading/);
});

test("form fields preserve label and error associations", async () => {
  for (const name of ["input.tsx", "select.tsx"]) {
    const field = await source(name);
    assert.match(field, /htmlFor=\{id\}/);
    assert.match(field, /aria-describedby=\{descriptionId\}/);
    assert.match(field, /aria-invalid/);
    assert.match(field, /role="alert"/);
  }
});

test("component CSS uses logical properties and Foundation variables", async () => {
  const css = await source("styles.css");
  assert.match(css, /padding-inline/);
  assert.match(css, /margin-block/);
  assert.match(css, /var\(--ys-/);
  assert.doesNotMatch(css, /padding-(left|right)|margin-(left|right)/);
});
