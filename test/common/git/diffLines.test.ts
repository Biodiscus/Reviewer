import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDiff } from "../../../src/common/git/diffLines";

test("an empty diff has no lines", () => {
  assert.deepEqual(parseDiff(""), []);
});

test("lines are classified by their role in the diff", () => {
  const diff = ["diff --git a/f b/f", "--- a/f", "+++ b/f", "@@ -1,2 +1,2 @@", " same", "-old", "+new", ""].join("\n");

  const kinds = parseDiff(diff).map((line) => line.kind);

  assert.deepEqual(kinds, ["header", "header", "header", "hunk", "context", "removed", "added"]);
});

test("a removed line that starts with dashes is not mistaken for a file header", () => {
  const diff = ["@@ -1 +1 @@", "--- a comment", "+++ a comment"].join("\n");

  const kinds = parseDiff(diff).map((line) => line.kind);

  assert.deepEqual(kinds, ["hunk", "removed", "added"]);
});

test("a diff without hunks, like a binary file, is all header", () => {
  const diff = ["diff --git a/f b/f", "Binary files a/f and b/f differ", ""].join("\n");

  const kinds = parseDiff(diff).map((line) => line.kind);

  assert.deepEqual(kinds, ["header", "header"]);
});

test("line numbers follow the hunk header on the old and new side", () => {
  const diff = ["@@ -10,3 +20,3 @@", " same", "-old", "+new", " same again"].join("\n");

  const lineNumbers = parseDiff(diff).map((line) => [line.oldLineNumber, line.newLineNumber]);

  assert.deepEqual(lineNumbers, [
    [undefined, undefined],
    [10, 20],
    [11, undefined],
    [undefined, 21],
    [12, 22],
  ]);
});

test("a missing-newline note gets no line numbers and does not shift the count", () => {
  const diff = ["@@ -1 +1 @@", "-old", "\\ No newline at end of file", "+new"].join("\n");

  const lines = parseDiff(diff);

  assert.equal(lines[2].oldLineNumber, undefined);
  assert.equal(lines[2].newLineNumber, undefined);
  assert.equal(lines[3].newLineNumber, 1);
});
