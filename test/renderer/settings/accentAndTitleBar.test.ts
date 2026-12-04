import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { applyAccent } from "../../../src/renderer/settings/accent.js";
import { keepTitleBarColorsInSync } from "../../../src/renderer/settings/titleBarColors.js";
import { createFakeReviewerApi } from "../support/fakeReviewerApi.js";

test("the accent is set on the document so the stylesheet can pick it up", () => {
  applyAccent("purple");

  assert.equal(document.documentElement.dataset.accent, "purple");
});

test("the title bar colours follow the top bar and are sent at start", () => {
  const setTitleBarColors = mock.fn(async (_colors: { color: string; symbolColor: string }) => {});
  const topbar = document.createElement("header");
  topbar.style.backgroundColor = "rgb(1, 2, 3)";
  topbar.style.color = "rgb(4, 5, 6)";
  document.body.append(topbar);

  keepTitleBarColorsInSync(createFakeReviewerApi({ setTitleBarColors }), topbar);

  assert.deepEqual(setTitleBarColors.mock.calls[0].arguments[0], { color: "rgb(1, 2, 3)", symbolColor: "rgb(4, 5, 6)" });
});
