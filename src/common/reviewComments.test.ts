import assert from "node:assert/strict";
import { test } from "node:test";
import { ReviewComments } from "./reviewComments";

test("a new review has no comments", () => {
  const review = new ReviewComments();

  assert.equal(review.count, 0);
  assert.equal(review.getComment("README.md"), "");
});

test("a placed comment is stored per file", () => {
  const review = new ReviewComments();

  review.setComment("README.md", "  Fix this typo  ");
  review.setComment("src/main.ts", "Why?");

  assert.equal(review.count, 2);
  assert.equal(review.getComment("README.md"), "Fix this typo");
});

test("placing a comment again replaces the earlier one", () => {
  const review = new ReviewComments();
  review.setComment("README.md", "First");

  review.setComment("README.md", "Second");

  assert.equal(review.count, 1);
  assert.equal(review.getComment("README.md"), "Second");
});

test("a blank comment removes the comment", () => {
  const review = new ReviewComments();
  review.setComment("README.md", "First");

  review.setComment("README.md", "   ");

  assert.equal(review.count, 0);
});

test("all lists every comment with its file", () => {
  const review = new ReviewComments();
  review.setComment("README.md", "Fix this typo");
  review.setComment("src/main.ts", "Why?");

  assert.deepEqual(review.all, [
    { path: "README.md", text: "Fix this typo" },
    { path: "src/main.ts", text: "Why?" },
  ]);
});

test("a removed comment is gone", () => {
  const review = new ReviewComments();
  review.setComment("README.md", "First");
  review.setComment("src/main.ts", "Why?");

  review.removeComment("README.md");

  assert.equal(review.count, 1);
  assert.equal(review.getComment("README.md"), "");
});
