import assert from "node:assert/strict";
import { test } from "node:test";
import type { DiffLine } from "./reviewerApi";
import { diffSuggestion, findCommentedCode } from "./suggestion";

const diffLines: DiffLine[] = [
  { kind: "context", text: " keep", oldLineNumber: 1, newLineNumber: 1 },
  { kind: "removed", text: "-old", oldLineNumber: 2 },
  { kind: "added", text: "+new one", newLineNumber: 2 },
  { kind: "added", text: "+new two", newLineNumber: 3 },
];

test("finds the code of commented added lines without the diff marker", () => {
  const code = findCommentedCode(diffLines, { kind: "added", startNumber: 2, endNumber: 3 });

  assert.deepEqual(code, ["new one", "new two"]);
});

test("finds the code of commented removed lines by their old line number", () => {
  const code = findCommentedCode(diffLines, { kind: "removed", startNumber: 2, endNumber: 2 });

  assert.deepEqual(code, ["old"]);
});

test("a suggestion shows the commented code as removed and the suggested code as added", () => {
  const lines = diffSuggestion(["a", "b"], "c");

  assert.deepEqual(lines, [
    { kind: "removed", text: "a" },
    { kind: "removed", text: "b" },
    { kind: "added", text: "c" },
  ]);
});

test("an empty suggestion only removes the commented code", () => {
  const lines = diffSuggestion(["a"], "");

  assert.deepEqual(lines, [{ kind: "removed", text: "a" }]);
});
