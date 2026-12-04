import assert from "node:assert/strict";
import { test } from "node:test";
import { describeTarget, ReviewComments, type CommentTarget } from "./reviewComments";

const readme = { path: "README.md" };
const main = { path: "src/main.ts" };
const createdAt = new Date("2026-12-04T12:00:00Z");

function messageTexts(review: ReviewComments, target: CommentTarget): string[] {
  return review.getMessages(target).map((message) => message.text);
}

test("a new review has no comments", () => {
  const review = new ReviewComments();

  assert.equal(review.count, 0);
  assert.deepEqual(review.getMessages(readme), []);
});

test("messages on a target form a thread in the order they were added", () => {
  const review = new ReviewComments();

  review.addMessage(readme, "  Fix this typo  ", createdAt);
  review.addMessage(readme, "Done?", createdAt);

  assert.deepEqual(messageTexts(review, readme), ["Fix this typo", "Done?"]);
  assert.equal(review.all.length, 1);
});

test("count is the number of messages over all threads", () => {
  const review = new ReviewComments();

  review.addMessage(readme, "Fix this typo", createdAt);
  review.addMessage(readme, "Done?", createdAt);
  review.addMessage(main, "Why?", createdAt);

  assert.equal(review.count, 3);
});

test("a blank message is ignored", () => {
  const review = new ReviewComments();

  review.addMessage(readme, "   ", createdAt);

  assert.equal(review.count, 0);
  assert.deepEqual(review.all, []);
});

test("all lists every thread with its target", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Fix this typo", createdAt);
  review.addMessage(main, "Why?", createdAt);

  assert.deepEqual(review.all, [
    { target: readme, messages: [{ text: "Fix this typo", createdAt }], isOutdated: false },
    { target: main, messages: [{ text: "Why?", createdAt }], isOutdated: false },
  ]);
});

test("an edited message keeps its place and its creation time", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "First", createdAt);
  review.addMessage(readme, "Second", createdAt);

  review.editMessage(readme, 0, "  Better  ");

  assert.deepEqual(review.getMessages(readme), [
    { text: "Better", createdAt },
    { text: "Second", createdAt },
  ]);
});

test("editing a message to blank keeps the old text", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "First", createdAt);

  review.editMessage(readme, 0, "   ");

  assert.deepEqual(messageTexts(review, readme), ["First"]);
});

test("a removed message leaves the rest of the thread", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "First", createdAt);
  review.addMessage(readme, "Second", createdAt);

  review.removeMessage(readme, 0);

  assert.deepEqual(messageTexts(review, readme), ["Second"]);
});

test("removing the last message removes the thread", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "First", createdAt);

  review.removeMessage(readme, 0);

  assert.deepEqual(review.all, []);
});

test("a removed thread is gone and other threads stay", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "First", createdAt);
  review.addMessage(readme, "Second", createdAt);
  review.addMessage(main, "Why?", createdAt);

  review.removeThread(readme);

  assert.equal(review.count, 1);
  assert.deepEqual(review.getMessages(readme), []);
});

test("a line thread is separate from the file thread and from other lines", () => {
  const review = new ReviewComments();
  const addedLine = { path: "README.md", line: { kind: "added" as const, startNumber: 3, endNumber: 3 } };
  const removedLine = { path: "README.md", line: { kind: "removed" as const, startNumber: 3, endNumber: 3 } };

  review.addMessage(readme, "File", createdAt);
  review.addMessage(addedLine, "Added", createdAt);
  review.addMessage(removedLine, "Removed", createdAt);

  assert.equal(review.all.length, 3);
  assert.deepEqual(messageTexts(review, addedLine), ["Added"]);
  assert.deepEqual(messageTexts(review, removedLine), ["Removed"]);
});

test("a line range thread is separate from a single line thread", () => {
  const review = new ReviewComments();
  const singleLine = { path: "README.md", line: { kind: "added" as const, startNumber: 3, endNumber: 3 } };
  const lineRange = { path: "README.md", line: { kind: "added" as const, startNumber: 3, endNumber: 5 } };

  review.addMessage(singleLine, "One", createdAt);
  review.addMessage(lineRange, "Several", createdAt);

  assert.equal(review.all.length, 2);
  assert.deepEqual(messageTexts(review, singleLine), ["One"]);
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

test("marking a file outdated marks every thread on that file and no others", () => {
  const review = new ReviewComments();
  const mainLine = { path: "src/main.ts", line: { kind: "added" as const, startNumber: 3, endNumber: 3 } };
  review.addMessage(main, "File comment", createdAt);
  review.addMessage(mainLine, "Line comment", createdAt);
  review.addMessage(readme, "Typo", createdAt);

  review.markFileOutdated("src/main.ts");

  assert.equal(review.isOutdated(main), true);
  assert.equal(review.isOutdated(mainLine), true);
  assert.equal(review.isOutdated(readme), false);
});

test("a thread stays outdated when it gets a reply", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Typo", createdAt);
  review.markFileOutdated("README.md");

  review.addMessage(readme, "Still a typo", createdAt);

  assert.equal(review.isOutdated(readme), true);
});
