import assert from "node:assert/strict";
import { test } from "node:test";
import { isRelevantChange } from "../../../src/common/git/watchedPaths";

test("a changed source file is relevant", () => {
  assert.equal(isRelevantChange("src/main.ts"), true);
});

test("changes inside node_modules are ignored", () => {
  assert.equal(isRelevantChange("node_modules/electron/index.js"), false);
  assert.equal(isRelevantChange("packages/app/node_modules/left-pad/index.js"), false);
});

test("git bookkeeping that changes the diff is relevant", () => {
  assert.equal(isRelevantChange(".git/index"), true);
  assert.equal(isRelevantChange(".git/HEAD"), true);
  assert.equal(isRelevantChange(".git/refs/heads/main"), true);
});

test("other git internals are ignored", () => {
  assert.equal(isRelevantChange(".git/objects/ab/cdef"), false);
  assert.equal(isRelevantChange(".git/FETCH_HEAD"), false);
});

test("Windows separators are understood", () => {
  assert.equal(isRelevantChange("node_modules\\a\\b.js"), false);
});
