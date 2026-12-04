import assert from "node:assert/strict";
import { test } from "node:test";
import { clampUiScalePercent } from "../../../src/common/settings/uiScale";

test("a scale inside the range is kept", () => {
  assert.equal(clampUiScalePercent(110), 110);
});

test("a scale below the range becomes the smallest scale", () => {
  assert.equal(clampUiScalePercent(40), 50);
});

test("a scale above the range becomes the largest scale", () => {
  assert.equal(clampUiScalePercent(210), 200);
});
