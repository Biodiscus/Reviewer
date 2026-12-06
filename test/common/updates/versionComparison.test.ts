import assert from "node:assert/strict";
import { test } from "node:test";
import { isNewerVersion } from "../../../src/common/updates/versionComparison";

test("a higher patch version is newer", () => {
  assert.equal(isNewerVersion("1.0.1", "1.0.0"), true);
});

test("a higher minor version is newer even when the patch is lower", () => {
  assert.equal(isNewerVersion("1.2.0", "1.1.9"), true);
});

test("versions are compared as numbers, not text", () => {
  assert.equal(isNewerVersion("1.10.0", "1.9.0"), true);
});

test("the leading v of a release tag is ignored", () => {
  assert.equal(isNewerVersion("v2.0.0", "1.9.9"), true);
});

test("the same version is not newer", () => {
  assert.equal(isNewerVersion("v1.2.3", "1.2.3"), false);
});

test("an older version is not newer", () => {
  assert.equal(isNewerVersion("1.0.0", "1.0.1"), false);
});
