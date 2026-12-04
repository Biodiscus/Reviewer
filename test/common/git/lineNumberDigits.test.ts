import assert from "node:assert/strict";
import { test } from "node:test";
import { countLineNumberDigits } from "../../../src/common/git/lineNumberDigits";
import type { DiffLine } from "../../../src/common/reviewerApi";

test("the digits of the highest line number decide the width", () => {
  const diffLines: DiffLine[] = [
    { kind: "context", text: " a", oldLineNumber: 9, newLineNumber: 9 },
    { kind: "removed", text: "-b", oldLineNumber: 120 },
    { kind: "added", text: "+c", newLineNumber: 99 },
  ];

  const result = countLineNumberDigits(diffLines);

  assert.equal(result, 3);
});

test("lines without numbers still need one digit", () => {
  const diffLines: DiffLine[] = [{ kind: "hunk", text: "@@ -1 +1 @@" }];

  const result = countLineNumberDigits(diffLines);

  assert.equal(result, 1);
});

test("an empty diff still needs one digit", () => {
  const result = countLineNumberDigits([]);

  assert.equal(result, 1);
});
