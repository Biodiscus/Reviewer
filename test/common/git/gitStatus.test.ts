import assert from "node:assert/strict";
import { test } from "node:test";
import { getChangeKind, parseGitStatus } from "../../../src/common/git/gitStatus";

test("a clean repository has no changed files", () => {
  const result = parseGitStatus("");

  assert.deepEqual(result, []);
});

test("modified and untracked files keep their status and path", () => {
  const output = " M src/a.ts\0?? notes with spaces.md\0";

  const result = parseGitStatus(output);

  assert.deepEqual(result, [
    { status: " M", path: "src/a.ts" },
    { status: "??", path: "notes with spaces.md" },
  ]);
});

test("a rename is listed once under its new path", () => {
  const output = "R  new.ts\0old.ts\0 M other.ts\0";

  const result = parseGitStatus(output);

  assert.deepEqual(result, [
    { status: "R ", path: "new.ts" },
    { status: " M", path: "other.ts" },
  ]);
});

test("status codes map to a kind of change", () => {
  assert.equal(getChangeKind(" M"), "modified");
  assert.equal(getChangeKind("??"), "added");
  assert.equal(getChangeKind("A "), "added");
  assert.equal(getChangeKind(" D"), "deleted");
  assert.equal(getChangeKind("R "), "renamed");
  assert.equal(getChangeKind("UU"), "conflict");
});

test("an unknown status code is a generic change", () => {
  assert.equal(getChangeKind("T "), "changed");
});
