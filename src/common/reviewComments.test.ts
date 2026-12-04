import assert from "node:assert/strict";
import { test } from "node:test";
import { describeTarget, ReviewComments } from "./reviewComments";

const readme = { path: "README.md" };
const main = { path: "src/main.ts" };

test("a new review has no comments", () => {
  const review = new ReviewComments();

  assert.equal(review.count, 0);
  assert.equal(review.getComment(readme), "");
});

test("a placed comment is stored per file", () => {
  const review = new ReviewComments();

  review.setComment(readme, "  Fix this typo  ");
  review.setComment(main, "Why?");

  assert.equal(review.count, 2);
  assert.equal(review.getComment(readme), "Fix this typo");
});

test("placing a comment again replaces the earlier one", () => {
  const review = new ReviewComments();
  review.setComment(readme, "First");

  review.setComment(readme, "Second");

  assert.equal(review.count, 1);
  assert.equal(review.getComment(readme), "Second");
});

test("a blank comment removes the comment", () => {
  const review = new ReviewComments();
  review.setComment(readme, "First");

  review.setComment(readme, "   ");

  assert.equal(review.count, 0);
});

test("all lists every comment with its target", () => {
  const review = new ReviewComments();
  review.setComment(readme, "Fix this typo");
  review.setComment(main, "Why?");

  assert.deepEqual(review.all, [
    { target: readme, text: "Fix this typo" },
    { target: main, text: "Why?" },
  ]);
});

test("a removed comment is gone", () => {
  const review = new ReviewComments();
  review.setComment(readme, "First");
  review.setComment(main, "Why?");

  review.removeComment(readme);

  assert.equal(review.count, 1);
  assert.equal(review.getComment(readme), "");
});

test("a line comment is separate from the file comment and from other lines", () => {
  const review = new ReviewComments();
  const addedLine = { path: "README.md", line: { kind: "added" as const, startNumber: 3, endNumber: 3 } };
  const removedLine = { path: "README.md", line: { kind: "removed" as const, startNumber: 3, endNumber: 3 } };

  review.setComment(readme, "File");
  review.setComment(addedLine, "Added");
  review.setComment(removedLine, "Removed");

  assert.equal(review.count, 3);
  assert.equal(review.getComment(addedLine), "Added");
  assert.equal(review.getComment(removedLine), "Removed");
});

test("a line range comment is separate from a single line comment", () => {
  const review = new ReviewComments();
  const singleLine = { path: "README.md", line: { kind: "added" as const, startNumber: 3, endNumber: 3 } };
  const lineRange = { path: "README.md", line: { kind: "added" as const, startNumber: 3, endNumber: 5 } };

  review.setComment(singleLine, "One");
  review.setComment(lineRange, "Several");

  assert.equal(review.count, 2);
  assert.equal(review.getComment(singleLine), "One");
});

test("a target is described by its path and line", () => {
  assert.equal(describeTarget(readme), "README.md");
  assert.equal(describeTarget({ path: "README.md", line: { kind: "added", startNumber: 3, endNumber: 3 } }), "README.md:3");
  assert.equal(
    describeTarget({ path: "README.md", line: { kind: "removed", startNumber: 3, endNumber: 3 } }),
    "README.md:3 (removed)",
  );
  assert.equal(
    describeTarget({ path: "README.md", line: { kind: "added", startNumber: 3, endNumber: 5 } }),
    "README.md:3-5",
  );
});
