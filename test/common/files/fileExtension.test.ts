import assert from "node:assert/strict";
import { test } from "node:test";
import { getFileExtension } from "../../../src/common/files/fileExtension";

test("the extension is the lowercase text after the last dot of the file name", () => {
  assert.equal(getFileExtension("src/main/App.TS"), "ts");
  assert.equal(getFileExtension("archive.tar.gz"), "gz");
});

test("a file without an extension has an empty extension", () => {
  assert.equal(getFileExtension("Makefile"), "");
  assert.equal(getFileExtension("src.old/Makefile"), "");
});

test("a dotfile has no extension", () => {
  assert.equal(getFileExtension("config/.gitignore"), "");
});
