import assert from "node:assert/strict";
import { test } from "node:test";
import { getPastedImageExtension, MAX_PASTED_IMAGE_BYTES } from "../../../src/common/review/pastedImage";

test("a png image gets the png extension", () => {
  assert.equal(getPastedImageExtension("image/png", new Uint8Array([1])), "png");
});

test("a type that is not a supported image is rejected", () => {
  assert.throws(() => getPastedImageExtension("image/svg+xml", new Uint8Array([1])), /type/);
});

test("an empty image is rejected", () => {
  assert.throws(() => getPastedImageExtension("image/png", new Uint8Array()), /empty or too large/);
});

test("an image above the size limit is rejected", () => {
  assert.throws(
    () => getPastedImageExtension("image/png", new Uint8Array(MAX_PASTED_IMAGE_BYTES + 1)),
    /empty or too large/,
  );
});

test("bytes that are not a byte array are rejected", () => {
  assert.throws(() => getPastedImageExtension("image/png", "text"), /empty or too large/);
});
