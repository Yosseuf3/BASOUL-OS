import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const tokens = JSON.parse(await readFile(new URL("../packages/tokens/src/tokens.json", import.meta.url)));
const themes = JSON.parse(await readFile(new URL("../packages/tokens/src/themes.json", import.meta.url)));

const luminance = (hex) => {
  const rgb = hex.slice(1, 7).match(/../g).map((value) => Number.parseInt(value, 16) / 255).map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
};
const contrast = (foreground, background) => {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
};

test("all themes expose the same semantic contract", () => {
  const contract = Object.keys(themes.dark).sort();
  for (const theme of Object.values(themes)) assert.deepEqual(Object.keys(theme).sort(), contract);
});

test("primary and secondary text meet AA in every theme", () => {
  for (const [name, theme] of Object.entries(themes)) {
    assert.ok(contrast(theme["text.primary"], theme["surface.canvas"]) >= 4.5, `${name} primary/canvas`);
    assert.ok(contrast(theme["text.secondary"], theme["surface.base"]) >= 4.5, `${name} secondary/base`);
    assert.ok(contrast(theme["action.primaryText"], theme["action.primary"]) >= 4.5, `${name} primary action`);
  }
});

test("token scales have required platform anchors", () => {
  assert.equal(tokens.color.neutral[950], "#080b0d");
  assert.equal(tokens.color.gold[500], "#d7ad43");
  assert.equal(tokens.size.controlMd, "2.75rem");
  assert.equal(tokens.motion.duration.normal, "180ms");
});

test("foundation CSS is RTL-safe and supports reduced motion", async () => {
  const css = await readFile(new URL("../packages/css/src/foundation.css", import.meta.url), "utf8");
  assert.match(css, /margin-inline/);
  assert.match(css, /prefers-reduced-motion/);
  assert.doesNotMatch(css, /margin-(left|right)|padding-(left|right)/);
});
