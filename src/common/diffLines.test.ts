import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDiff } from "./diffLines";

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
