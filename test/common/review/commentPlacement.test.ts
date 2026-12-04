import assert from "node:assert/strict";
import { test } from "node:test";
import type { DiffLine } from "../../../src/common/reviewerApi";
import type { CommentTarget } from "../../../src/common/review/reviewComments";
import { placeTargetsByRow } from "../../../src/common/review/commentPlacement";

const shownLines: DiffLine[] = [
  { kind: "context", text: " keep", oldLineNumber: 1, newLineNumber: 1 },
  { kind: "added", text: "+new one", newLineNumber: 2 },
  { kind: "added", text: "+new two", newLineNumber: 3 },
];

function addedTarget(startNumber: number, endNumber: number): CommentTarget {
  return { path: "a.ts", line: { kind: "added", startNumber, endNumber } };
}

test("a target is placed on the row of its last commented line", () => {
  const target = addedTarget(2, 3);

  const { targetsByRow, unplacedTargets } = placeTargetsByRow(shownLines, [target]);

  assert.deepEqual([...targetsByRow], [[2, [target]]]);
  assert.deepEqual(unplacedTargets, []);
});

test("targets on the same row stay in the given order", () => {
  const first = addedTarget(3, 3);
  const second = addedTarget(2, 3);

  const { targetsByRow } = placeTargetsByRow(shownLines, [first, second]);

  assert.deepEqual(targetsByRow.get(2), [first, second]);
});

test("a target without a shown row is unplaced", () => {
  const hiddenTarget = addedTarget(9, 9);

  const { targetsByRow, unplacedTargets } = placeTargetsByRow(shownLines, [hiddenTarget]);

  assert.equal(targetsByRow.size, 0);
  assert.deepEqual(unplacedTargets, [hiddenTarget]);
});
