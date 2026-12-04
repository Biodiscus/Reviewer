import assert from "node:assert/strict";
import { test } from "node:test";
import type { DiffLine } from "../../../src/common/reviewerApi";
import { createRange, isSingleKind, splitIntoRuns, toCommentedLine } from "../../../src/common/review/diffSelection";

const diffLines: DiffLine[] = [
  { kind: "context", text: " keep", oldLineNumber: 1, newLineNumber: 1 },
  { kind: "removed", text: "-old one", oldLineNumber: 2 },
  { kind: "removed", text: "-old two", oldLineNumber: 3 },
  { kind: "added", text: "+new one", newLineNumber: 2 },
  { kind: "added", text: "+new two", newLineNumber: 3 },
];

test("a range runs from the upper row to the lower row whatever the click order", () => {
  assert.deepEqual(createRange(3, 1), { firstRow: 1, lastRow: 3 });
});

test("a range of rows with one kind is a single kind", () => {
  assert.equal(isSingleKind(diffLines, { firstRow: 1, lastRow: 2 }), true);
});

test("a range across removed and added rows is not a single kind", () => {
  assert.equal(isSingleKind(diffLines, { firstRow: 2, lastRow: 3 }), false);
});

test("rows are split into runs of the same kind", () => {
  assert.deepEqual(splitIntoRuns(diffLines), [
    { firstRow: 0, lastRow: 0 },
    { firstRow: 1, lastRow: 2 },
    { firstRow: 3, lastRow: 4 },
  ]);
});

test("no rows give no runs", () => {
  assert.deepEqual(splitIntoRuns([]), []);
});

test("selected removed rows are commented by their old line numbers", () => {
  const commentedLine = toCommentedLine(diffLines, { firstRow: 1, lastRow: 2 });

  assert.deepEqual(commentedLine, { kind: "removed", startNumber: 2, endNumber: 3 });
});

test("selected added rows are commented by their new line numbers", () => {
  const commentedLine = toCommentedLine(diffLines, { firstRow: 3, lastRow: 4 });

  assert.deepEqual(commentedLine, { kind: "added", startNumber: 2, endNumber: 3 });
});

test("a selected unchanged row is commented as a context line", () => {
  const commentedLine = toCommentedLine(diffLines, { firstRow: 0, lastRow: 0 });

  assert.deepEqual(commentedLine, { kind: "context", startNumber: 1, endNumber: 1 });
});
