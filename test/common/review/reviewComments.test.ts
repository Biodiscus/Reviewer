import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildReviewPrompt,
  describeTarget,
  GENERAL_COMMENT_TARGET,
  getThreadStatus,
  isAnsweredByClaude,
  ReviewComments,
  type CommentTarget,
} from "../../../src/common/review/reviewComments";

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

test("count is the number of threads, replies not included", () => {
  const review = new ReviewComments();

  review.addMessage(readme, "Fix this typo", createdAt);
  review.addMessage(readme, "Done?", createdAt);
  review.addMessage(main, "Why?", createdAt);

  assert.equal(review.count, 2);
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
    { target: readme, messages: [{ author: "user", text: "Fix this typo", attachments: [], createdAt, isPending: true }], isOutdated: false },
    { target: main, messages: [{ author: "user", text: "Why?", attachments: [], createdAt, isPending: true }], isOutdated: false },
  ]);
});

test("an edited message keeps its place and its creation time", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "First", createdAt);
  review.addMessage(readme, "Second", createdAt);

  review.editMessage(readme, 0, "  Better  ", []);

  assert.deepEqual(review.getMessages(readme), [
    { author: "user", text: "Better", attachments: [], createdAt, isPending: true },
    { author: "user", text: "Second", attachments: [], createdAt, isPending: true },
  ]);
});

test("editing a message to blank keeps the old text", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "First", createdAt);

  review.editMessage(readme, 0, "   ", []);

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

test("the review prompt numbers every thread and shows who wrote each message", () => {
  const review = new ReviewComments();
  const mainLines = { path: "src/main.ts", line: { kind: "added" as const, startNumber: 3, endNumber: 5 } };
  review.addMessage(readme, "Fix this typo", createdAt);
  review.addClaudeReplies(review.all, [{ threadNumber: 1, text: "Which one?" }], createdAt);
  review.addMessage(readme, "The title", createdAt);
  review.addMessage(mainLines, "Why a loop?", createdAt);

  const prompt = buildReviewPrompt(review.all);

  assert.match(prompt, /## Thread 1: README\.md\n\nReviewer: Fix this typo\n\nClaude: Which one\?\n\nReviewer: The title/);
  assert.match(prompt, /## Thread 2: src\/main\.ts:3-5\n\nReviewer: Why a loop\?/);
});

test("the review prompt tells Claude when the code changed after a comment", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Typo", createdAt);
  review.markFileOutdated("README.md");

  const prompt = buildReviewPrompt(review.all);

  assert.match(prompt, /code changed after this comment/);
});

test("a new message is pending until Claude has seen it", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Typo", createdAt);
  review.addMessage(main, "Rename this", createdAt);
  review.addClaudeReplies([review.all[1]], [{ threadNumber: 1, text: "Renamed" }], createdAt);

  assert.deepEqual(
    review.pending.map((thread) => thread.target),
    [readme],
  );
  assert.deepEqual(
    review.getMessages(main).map((message) => message.isPending),
    [false, false],
  );
});

test("a message added after Claude's reply is pending again", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Typo", createdAt);
  review.addClaudeReplies(review.all, [{ threadNumber: 1, text: "Fixed" }], createdAt);

  review.addMessage(readme, "Still wrong", createdAt);

  assert.equal(review.getMessages(readme)[2].isPending, true);
  assert.equal(isAnsweredByClaude(review.getMessages(readme)), false);
});

test("a thread is answered when Claude wrote last and nothing is pending", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Typo", createdAt);
  review.addClaudeReplies(review.all, [{ threadNumber: 1, text: "Fixed" }], createdAt);

  assert.equal(isAnsweredByClaude(review.getMessages(readme)), true);
});

test("editing a message that Claude saw makes it pending again", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Typo", createdAt);
  review.addClaudeReplies(review.all, [{ threadNumber: 1, text: "Fixed" }], createdAt);

  review.editMessage(readme, 0, "Another typo", []);

  assert.equal(review.getMessages(readme)[0].isPending, true);
  assert.equal(isAnsweredByClaude(review.getMessages(readme)), false);
});

test("a message edited while Claude was answering stays pending", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Typo", createdAt);
  const askedThreads = review.all;
  review.editMessage(readme, 0, "Another typo", []);

  review.addClaudeReplies(askedThreads, [{ threadNumber: 1, text: "Fixed" }], createdAt);

  assert.equal(review.getMessages(readme)[0].isPending, true);
});

test("Claude's replies after an edited message are discarded before sending again", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Typo", createdAt);
  review.addClaudeReplies(review.all, [{ threadNumber: 1, text: "Fixed" }], createdAt);
  review.addMessage(readme, "Thanks", createdAt);
  review.editMessage(readme, 0, "Another typo", []);

  const changedTargets = review.discardRepliesToPendingMessages();

  assert.deepEqual(changedTargets, [readme]);
  assert.deepEqual(messageTexts(review, readme), ["Another typo", "Thanks"]);
});

test("Claude's replies before a new message are kept", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Typo", createdAt);
  review.addClaudeReplies(review.all, [{ threadNumber: 1, text: "Fixed" }], createdAt);
  review.addMessage(readme, "Thanks", createdAt);

  const changedTargets = review.discardRepliesToPendingMessages();

  assert.deepEqual(changedTargets, []);
  assert.deepEqual(messageTexts(review, readme), ["Typo", "Fixed", "Thanks"]);
});

test("a Claude reply is added to the thread it answers", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Typo", createdAt);
  review.addMessage(main, "Rename this", createdAt);

  const repliedTargets = review.addClaudeReplies(review.all, [{ threadNumber: 2, text: "Done" }], createdAt);

  assert.deepEqual(repliedTargets, [main]);
  assert.deepEqual(messageTexts(review, main), ["Rename this", "Done"]);
  assert.equal(review.getMessages(main)[1].author, "claude");
  assert.deepEqual(messageTexts(review, readme), ["Typo"]);
});

test("a reply to a thread that was removed meanwhile is dropped", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Typo", createdAt);
  const askedThreads = review.all;
  review.removeThread(readme);

  const repliedTargets = review.addClaudeReplies(askedThreads, [{ threadNumber: 1, text: "Fixed" }], createdAt);

  assert.deepEqual(repliedTargets, []);
  assert.equal(review.count, 0);
});

test("a reply to an unknown thread number is rejected", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Typo", createdAt);

  assert.throws(() => review.addClaudeReplies(review.all, [{ threadNumber: 5, text: "?" }], createdAt), /thread 5/);
});

function reviewAnsweredByClaude(target: CommentTarget): ReviewComments {
  const review = new ReviewComments();
  review.addMessage(target, "Please improve this", createdAt);
  review.addClaudeReplies(review.all, [{ threadNumber: 1, text: "```suggestion\nbetter\n```" }], createdAt);
  return review;
}

test("a thread Claude answered waits for a decision", () => {
  const review = reviewAnsweredByClaude(readme);

  assert.equal(getThreadStatus(review.getMessages(readme)), "answered");
});

test("an accepted suggestion shows the thread as accepted", () => {
  const review = reviewAnsweredByClaude(readme);

  review.acceptLatestSuggestion(readme);

  assert.equal(getThreadStatus(review.getMessages(readme)), "accepted");
});

test("a new comment on an accepted thread makes it pending again", () => {
  const review = reviewAnsweredByClaude(readme);
  review.acceptLatestSuggestion(readme);

  review.addMessage(readme, "One more thing", createdAt);

  assert.equal(getThreadStatus(review.getMessages(readme)), undefined);
});

test("a rejected suggestion keeps the thread rejected while the reason is pending", () => {
  const review = reviewAnsweredByClaude(readme);

  review.rejectLatestSuggestion(readme);
  review.addMessage(readme, "Rejected your suggestion: too clever", createdAt);

  assert.equal(getThreadStatus(review.getMessages(readme)), "rejected");
});

test("a new answer from Claude replaces the rejected status", () => {
  const review = reviewAnsweredByClaude(readme);
  review.rejectLatestSuggestion(readme);
  review.addMessage(readme, "Rejected your suggestion: too clever", createdAt);

  review.addClaudeReplies(review.pending, [{ threadNumber: 1, text: "Simpler?" }], createdAt);

  assert.equal(getThreadStatus(review.getMessages(readme)), "answered");
});

test("a thread without an answer from Claude has no status", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "Typo", createdAt);

  assert.equal(getThreadStatus(review.getMessages(readme)), undefined);
});

test("accepting a suggestion clears the outdated mark of its thread", () => {
  const review = reviewAnsweredByClaude(readme);
  review.markFileOutdated("README.md");

  review.acceptLatestSuggestion(readme);

  assert.equal(review.isOutdated(readme), false);
});

test("a file change after accepting does not make the accepted thread outdated", () => {
  const review = reviewAnsweredByClaude(readme);
  review.acceptLatestSuggestion(readme);

  review.markFileOutdated("README.md");

  assert.equal(review.isOutdated(readme), false);
});

test("the review prompt lists the files attached to a comment", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "See the log", createdAt, [{ name: "build.log", path: "/tmp/a/build.log" }]);

  const prompt = buildReviewPrompt(review.all);

  assert.match(prompt, /Reviewer: See the log\nAttached file build\.log: \/tmp\/a\/build\.log/);
});

test("editing a message replaces its attachments", () => {
  const review = new ReviewComments();
  review.addMessage(readme, "See the log", createdAt, [{ name: "build.log", path: "/tmp/a/build.log" }]);

  review.editMessage(readme, 0, "See the log", []);

  assert.deepEqual(review.getMessages(readme)[0].attachments, []);
});

test("a general comment is described as such and is told to Claude as a thread about the whole change", () => {
  const review = new ReviewComments();
  review.addMessage(GENERAL_COMMENT_TARGET, "Split this into two changes", createdAt);

  const prompt = buildReviewPrompt(review.pending);

  assert.equal(describeTarget(GENERAL_COMMENT_TARGET), "General comment");
  assert.match(prompt, /## Thread 1: General comment\n\nReviewer: Split this into two changes/);
  assert.match(prompt, /A thread named General comment is about the whole change/);
});
