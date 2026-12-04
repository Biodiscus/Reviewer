import assert from "node:assert/strict";
import { test } from "node:test";
import { showFileContent } from "../../../src/common/git/commitContent";
import type { DiffLine } from "../../../src/common/reviewerApi";

test("removed lines are left out of the file content", () => {
  const diffLines: DiffLine[] = [
    { kind: "context", text: " keep", oldLineNumber: 1, newLineNumber: 1 },
    { kind: "removed", text: "-old", oldLineNumber: 2 },
    { kind: "added", text: "+new", newLineNumber: 2 },
  ];

  const result = showFileContent(diffLines);

  assert.deepEqual(result, [
    { kind: "context", text: " keep", oldLineNumber: 1, newLineNumber: 1 },
    { kind: "context", text: " new", newLineNumber: 2 },
  ]);
});
