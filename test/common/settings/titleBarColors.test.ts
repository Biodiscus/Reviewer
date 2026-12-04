import assert from "node:assert/strict";
import { test } from "node:test";
import { validateTitleBarColors } from "../../../src/common/settings/titleBarColors";

test("two solid rgb colours are accepted", () => {
  const colors = { color: "rgb(243, 243, 243)", symbolColor: "rgb(97, 97, 97)" };

  assert.deepEqual(validateTitleBarColors(colors), colors);
});

test("unknown keys are dropped", () => {
  const colors = { color: "rgb(1, 2, 3)", symbolColor: "rgb(4, 5, 6)" };

  assert.deepEqual(validateTitleBarColors({ ...colors, extra: "value" }), colors);
});

const invalidColors: [string, unknown][] = [
  ["a hex colour", { color: "#f3f3f3", symbolColor: "rgb(97, 97, 97)" }],
  ["a colour with transparency", { color: "rgba(0, 0, 0, 0.5)", symbolColor: "rgb(97, 97, 97)" }],
  ["a symbol colour that is not a string", { color: "rgb(1, 2, 3)", symbolColor: 12 }],
  ["a missing symbol colour", { color: "rgb(1, 2, 3)" }],
];

for (const [description, colors] of invalidColors) {
  test(`${description} is rejected`, () => {
    assert.throws(() => validateTitleBarColors(colors), /Invalid title bar colour/);
  });
}
