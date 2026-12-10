import assert from "node:assert/strict";
import { test } from "node:test";
import { createHiddenFileMatcher, DEFAULT_HIDDEN_FILE_PATTERNS } from "../../../src/common/files/hiddenFiles";

test("no patterns hide nothing", () => {
  const isHidden = createHiddenFileMatcher([]);

  assert.equal(isHidden("src/app.test.ts"), false);
});

test("a pattern without a slash matches the file name in any folder", () => {
  const isHidden = createHiddenFileMatcher(["*.test.*"]);

  assert.equal(isHidden("app.test.ts"), true);
  assert.equal(isHidden("src/deep/app.test.ts"), true);
  assert.equal(isHidden("src/app.ts"), false);
  assert.equal(isHidden("src/app.test.ts/readme.md"), false);
});

test("a pattern with a slash matches the whole path", () => {
  const isHidden = createHiddenFileMatcher(["docs/*.md"]);

  assert.equal(isHidden("docs/guide.md"), true);
  assert.equal(isHidden("docs/api/guide.md"), false);
  assert.equal(isHidden("src/docs/guide.md"), false);
});

test("a double star crosses folders and also matches none", () => {
  const isHidden = createHiddenFileMatcher(["**/tests/**"]);

  assert.equal(isHidden("tests/app.ts"), true);
  assert.equal(isHidden("src/tests/unit/app.ts"), true);
  assert.equal(isHidden("src/latests/app.ts"), false);
});

test("a question mark matches one character and dots are literal", () => {
  const isHidden = createHiddenFileMatcher(["v?.json"]);

  assert.equal(isHidden("v1.json"), true);
  assert.equal(isHidden("v10.json"), false);
  assert.equal(isHidden("v1xjson"), false);
});

test("a file is hidden when any pattern matches", () => {
  const isHidden = createHiddenFileMatcher(["*.md", "*.lock"]);

  assert.equal(isHidden("yarn.lock"), true);
  assert.equal(isHidden("README.md"), true);
  assert.equal(isHidden("main.ts"), false);
});

test("the default patterns hide common test files and keep source files", () => {
  const isHidden = createHiddenFileMatcher(DEFAULT_HIDDEN_FILE_PATTERNS);

  const hiddenPaths = ["a.test.ts", "a.spec.js", "a_test.go", "test_a.py", "test/a.ts", "src/tests/a.ts", "src/__tests__/a.js"];
  assert.deepEqual(hiddenPaths.filter((path) => !isHidden(path)), []);
  assert.equal(isHidden("src/contest.ts"), false);
});
