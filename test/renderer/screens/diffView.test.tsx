import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { act } from "preact/test-utils";
import type { DiffLine } from "../../../src/common/reviewerApi";
import { DiffView } from "../../../src/renderer/screens/diffView.js";
import { h } from "../../../src/renderer/vendor/preact.js";
import { mount, settle } from "../support/dom.js";
import { CHANGED_PATH, DIFF_LINES, loadProjectModel } from "../support/project.js";

const CODE_LINES = DIFF_LINES.filter((line) => line.kind !== "header" && line.kind !== "hunk");

const ADDED_RUN: DiffLine[] = [
  { kind: "added", text: "+one", newLineNumber: 1 },
  { kind: "added", text: "+two", newLineNumber: 2 },
  { kind: "added", text: "+three", newLineNumber: 3 },
];

async function mountDiff(diffLines: DiffLine[], options: { isReadOnly?: boolean } = {}) {
  const { model } = await loadProjectModel();
  const container = mount(
    <DiffView model={model} diffLines={diffLines} path={CHANGED_PATH} targetsByRow={new Map()} isReadOnly={options.isReadOnly} />,
  );
  return { container, model };
}

const observerCallbacks: IntersectionObserverCallback[] = [];

class ControlledIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    observerCallbacks.push(callback);
  }
  observe(): void {}
  disconnect(): void {}
}

async function scrollNearViewport(): Promise<void> {
  const nearEntry = [{ isIntersecting: true }] as IntersectionObserverEntry[];
  await act(() => observerCallbacks.forEach((callback) => callback(nearEntry, undefined as never)));
}

beforeEach(() => {
  document.body.replaceChildren();
  observerCallbacks.length = 0;
  globalThis.IntersectionObserver = ControlledIntersectionObserver as unknown as typeof IntersectionObserver;
});

test("every line is shown with its kind and line numbers", async () => {
  const { container } = await mountDiff(CODE_LINES);

  const rows = [...container.querySelectorAll(".diff-line")];
  assert.deepEqual(
    rows.map((row) => row.className.replace(" selected", "")),
    ["diff-line diff-context", "diff-line diff-removed", "diff-line diff-added"],
  );
  assert.deepEqual(
    [...rows[2].querySelectorAll(".line-number")].map((number) => number.textContent),
    ["", "2"],
  );
});

test("the old line number column is left out when nothing was removed", async () => {
  const { container } = await mountDiff(ADDED_RUN);

  assert.ok(container.querySelector(".diff.without-old-numbers"));
  assert.equal(container.querySelectorAll(".diff-line:first-child .line-number").length, 1);
});

test("the marker is separated from the code of the line", async () => {
  const { container } = await mountDiff(ADDED_RUN);

  const firstLine = container.querySelector(".line-text")!;
  assert.equal(firstLine.querySelector(".diff-marker")!.textContent, "+");
  assert.equal(firstLine.textContent, "+one");
});

test("the diff uses the font settings", async () => {
  const { container, model } = await mountDiff(ADDED_RUN);
  model.settings.value = { ...model.settings.value, diffFontSize: 20, tabSize: 2, showFontLigatures: false };
  await settle();

  const diff = container.querySelector<HTMLElement>(".diff")!;
  assert.equal(diff.style.fontSize, "20px");
  assert.equal(diff.style.getPropertyValue("--line-number-digits"), "1");
});

test("commenting on a line opens an editor for exactly that line", async () => {
  const { container, model } = await mountDiff(CODE_LINES);

  container.querySelectorAll<HTMLElement>('[aria-label="Comment on this line"]')[2].click();
  await settle();

  const [draft] = model.drafts.value.values();
  assert.deepEqual(draft.target, { path: CHANGED_PATH, line: { kind: "added", startNumber: 2, endNumber: 2 } });
});

test("the context line can be commented on too", async () => {
  const { container, model } = await mountDiff(CODE_LINES);

  container.querySelectorAll<HTMLElement>('[aria-label="Comment on this line"]')[0].click();
  await settle();

  assert.equal([...model.drafts.value.values()][0].target.line!.kind, "context");
});

test("commenting on a section covers the whole run of changed lines", async () => {
  const { container, model } = await mountDiff(ADDED_RUN);

  container.querySelector<HTMLElement>('[aria-label="Comment on this section"]')!.click();
  await settle();

  assert.deepEqual([...model.drafts.value.values()][0].target.line, { kind: "added", startNumber: 1, endNumber: 3 });
});

test("shift-clicking line numbers selects a range to comment on", async () => {
  const { container, model } = await mountDiff(ADDED_RUN);
  const lineNumbers = container.querySelectorAll<HTMLElement>(".diff-line .line-number");

  lineNumbers[0].click();
  await settle();
  lineNumbers[2].dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true }));
  await settle();
  assert.equal(container.querySelectorAll(".diff-line.selected").length, 3);

  container.querySelector<HTMLElement>('[aria-label="Comment on the selected lines"]')!.click();
  await settle();

  assert.deepEqual([...model.drafts.value.values()][0].target.line, { kind: "added", startNumber: 1, endNumber: 3 });
});

test("a selection cannot mix added and removed lines", async () => {
  const { container } = await mountDiff(CODE_LINES);
  const lineNumbers = container.querySelectorAll<HTMLElement>(".diff-line .line-number");

  lineNumbers[2].click();
  await settle();
  lineNumbers[lineNumbers.length - 1].dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true }));
  await settle();

  assert.equal(container.querySelectorAll(".diff-line.selected").length, 1);
});

test("a read-only diff has no comment buttons", async () => {
  const { container } = await mountDiff(CODE_LINES, { isReadOnly: true });

  assert.equal(container.querySelector("button"), null);
});

test("lines of a known language are highlighted once the diff is near the screen", async () => {
  const { container } = await mountDiff(ADDED_RUN);
  await scrollNearViewport();
  await settle();
  await settle();

  assert.ok(container.querySelectorAll(".line-text .token").length > 0);
});

test("lines stay plain while the diff is far from the screen", async () => {
  const { container } = await mountDiff(ADDED_RUN);
  await settle();
  await settle();

  assert.equal(container.querySelectorAll(".line-text .token").length, 0);
});
