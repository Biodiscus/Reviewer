import assert from "node:assert/strict";
import { test } from "node:test";
import { findMatchOffsets } from "../../../src/common/search/textMatches";

test("every place the query occurs is found", () => {
  assert.deepEqual(findMatchOffsets("stop the stop", "stop"), [0, 9]);
});

test("the case of the text and the query is ignored", () => {
  assert.deepEqual(findMatchOffsets("Stop STOP", "stop"), [0, 5]);
});

test("matches do not overlap", () => {
  assert.deepEqual(findMatchOffsets("aaaa", "aa"), [0, 2]);
});

test("an empty query matches nothing", () => {
  assert.deepEqual(findMatchOffsets("anything", ""), []);
});
