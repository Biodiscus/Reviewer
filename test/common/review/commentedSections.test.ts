import assert from "node:assert/strict";
import { test } from "node:test";
import type { DiffLine } from "../../../src/common/reviewerApi";
import { isCommentedContextLine, showCommentedSections } from "../../../src/common/review/commentedSections";

function createContextLine(lineNumber: number): DiffLine {
  return { kind: "context", text: ` line ${lineNumber}`, oldLineNumber: lineNumber, newLineNumber: lineNumber };
}

const fullDiffLines: DiffLine[] = [
  { kind: "hunk", text: "@@ -1,12 +1,12 @@" },
  ...Array.from({ length: 12 }, (_, index) => createContextLine(index + 1)),
];

const diffLines: DiffLine[] = [
  { kind: "hunk", text: "@@ -1,2 +1,2 @@" },
  createContextLine(1),
  createContextLine(2),
];

test("the diff is unchanged when no unchanged line has a comment", () => {
  assert.equal(showCommentedSections(diffLines, fullDiffLines, []), diffLines);
});

test("the lines around a comment outside the diff are shown after the diff lines", () => {
  const sectionLines = showCommentedSections(diffLines, fullDiffLines, [
    { kind: "context", startNumber: 10, endNumber: 10 },
  ]);

  const shownNumbers = sectionLines.map((diffLine) => diffLine.newLineNumber ?? "@@");
  assert.deepEqual(shownNumbers, ["@@", 1, 2, "@@", 7, 8, 9, 10, 11, 12]);
});

test("a comment next to the diff joins its section", () => {
  const sectionLines = showCommentedSections(diffLines, fullDiffLines, [
    { kind: "context", startNumber: 4, endNumber: 4 },
  ]);

  const shownNumbers = sectionLines.map((diffLine) => diffLine.newLineNumber ?? "@@");
  assert.deepEqual(shownNumbers, ["@@", 1, 2, 3, 4, 5, 6, 7]);
});

test("only unchanged lines in the commented range count as commented", () => {
  const commentedLines = [{ kind: "context" as const, startNumber: 2, endNumber: 3 }];

  assert.equal(isCommentedContextLine(createContextLine(3), commentedLines), true);
  assert.equal(isCommentedContextLine(createContextLine(4), commentedLines), false);
  assert.equal(isCommentedContextLine({ kind: "added", text: "+a", newLineNumber: 3 }, commentedLines), false);
});
