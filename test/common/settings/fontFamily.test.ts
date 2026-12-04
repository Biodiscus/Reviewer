import assert from "node:assert/strict";
import { test } from "node:test";
import { isMonospacedFont, toCssFontFamily, type MeasureText } from "../../../src/common/settings/fontFamily";

const measureTextWithFixedCharacterWidths: MeasureText = (cssFontFamily, text) => {
  const isMonospacedFamily = cssFontFamily === '"Mono"';
  const characterWidth = isMonospacedFamily || text.startsWith("i") ? 6 : 10;
  return text.length * characterWidth;
};

test("a font with equal character widths is monospaced", () => {
  assert.equal(isMonospacedFont("Mono", measureTextWithFixedCharacterWidths), true);
});

test("a font with different character widths is not monospaced", () => {
  assert.equal(isMonospacedFont("Proportional", measureTextWithFixedCharacterWidths), false);
});

test("font names are quoted so names like '3270 Medium' stay valid CSS", () => {
  assert.equal(toCssFontFamily("3270 Medium"), '"3270 Medium"');
});

test("the generic monospace family is not quoted", () => {
  assert.equal(toCssFontFamily("monospace"), "monospace");
});
