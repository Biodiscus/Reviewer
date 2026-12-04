import assert from "node:assert/strict";
import { test } from "node:test";
import { GENERIC_MONOSPACE } from "../../../src/common/settings/fontFamily";
import { listInstalledFontFamilies, showFontOptions } from "../../../src/renderer/settings/fontSelect.js";

function listOptions(select: HTMLSelectElement): string[] {
  return [...select.options].map((option) => option.value);
}

test("installed font families are listed once and sorted", async () => {
  window.queryLocalFonts = async () => [{ family: "Zed" }, { family: "Alpha" }, { family: "Zed" }];

  assert.deepEqual(await listInstalledFontFamilies(), ["Alpha", "Zed"]);
});

test("the options start with the generic monospace font and select the chosen one", () => {
  const select = document.createElement("select");

  showFontOptions(select, ["Alpha", "Zed"], "Alpha");

  assert.deepEqual(listOptions(select), [GENERIC_MONOSPACE, "Alpha", "Zed"]);
  // happy-dom drops the selection of an option after the second one, so the chosen font has to come second.
  assert.equal(select.value, "Alpha");
});

test("a chosen font that is not in the list stays available", () => {
  const select = document.createElement("select");

  showFontOptions(select, ["Alpha"], "Gone Font");

  assert.deepEqual(listOptions(select), [GENERIC_MONOSPACE, "Alpha", "Gone Font"]);
});

test("showing options again replaces the earlier ones", () => {
  const select = document.createElement("select");
  showFontOptions(select, ["Alpha", "Beta"], GENERIC_MONOSPACE);

  showFontOptions(select, ["Beta"], GENERIC_MONOSPACE);

  assert.deepEqual(listOptions(select), [GENERIC_MONOSPACE, "Beta"]);
});
