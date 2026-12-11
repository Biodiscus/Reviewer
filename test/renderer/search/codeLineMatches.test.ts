import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { findMatchRanges, listSearchableCodeLines } from "../../../src/renderer/search/codeLineMatches.js";

function createView(html: string): HTMLElement {
  const view = document.createElement("div");
  view.innerHTML = html;
  document.body.append(view);
  return view;
}

beforeEach(() => {
  document.body.replaceChildren();
});

test("a match that spans highlighted tokens is found as one range", () => {
  const view = createView('<div class="diff-line"><span class="line-text"><span>const</span><span> count</span></span></div>');

  const ranges = findMatchRanges(listSearchableCodeLines(view), "t co");

  assert.deepEqual(ranges.map((range) => range.toString()), ["t co"]);
});

test("lines of a collapsed file are searched", () => {
  const view = createView('<article class="collapsed"><div class="diff-line"><span class="line-text">count</span></div></article>');

  assert.equal(listSearchableCodeLines(view).length, 1);
});

test("lines of a hidden tab are not searched", () => {
  const view = createView('<section hidden><div class="diff-line"><span class="line-text">count</span></div></section>');

  assert.deepEqual(listSearchableCodeLines(view), []);
});

test("text outside the code lines is not searched", () => {
  const view = createView('<div class="file-name">count</div>');

  assert.deepEqual(listSearchableCodeLines(view), []);
});
