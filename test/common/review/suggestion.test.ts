import assert from "node:assert/strict";
import { test } from "node:test";
import type { DiffLine } from "../../../src/common/reviewerApi";
import type { CommentTarget, ReviewMessage } from "../../../src/common/review/reviewComments";
import {
  applySuggestionToText,
  diffSuggestion,
  findCommentedCode,
  findLastCommentedRowIndex,
  canApplyChanges,
  findOpenChanges,
  listOpenSuggestions,
  findSuggestion,
  validateSuggestionRequest,
  type SuggestionRequest,
} from "../../../src/common/review/suggestion";

const diffLines: DiffLine[] = [
  { kind: "context", text: " keep", oldLineNumber: 1, newLineNumber: 1 },
  { kind: "removed", text: "-old", oldLineNumber: 2 },
  { kind: "added", text: "+new one", newLineNumber: 2 },
  { kind: "added", text: "+new two", newLineNumber: 3 },
];

test("finds the code of commented added lines without the diff marker", () => {
  const code = findCommentedCode(diffLines, { kind: "added", startNumber: 2, endNumber: 3 });

  assert.deepEqual(code, ["new one", "new two"]);
});

test("finds the code of commented removed lines by their old line number", () => {
  const code = findCommentedCode(diffLines, { kind: "removed", startNumber: 2, endNumber: 2 });

  assert.deepEqual(code, ["old"]);
});

test("a suggestion shows the commented code as removed and the suggested code as added", () => {
  const lines = diffSuggestion(["a", "b"], "c");

  assert.deepEqual(lines, [
    { kind: "removed", text: "a" },
    { kind: "removed", text: "b" },
    { kind: "added", text: "c" },
  ]);
});

test("an empty suggestion only removes the commented code", () => {
  const lines = diffSuggestion(["a"], "");

  assert.deepEqual(lines, [{ kind: "removed", text: "a" }]);
});

test("finds the row of the last commented line", () => {
  const rowIndex = findLastCommentedRowIndex(diffLines, { kind: "added", startNumber: 2, endNumber: 3 });

  assert.equal(rowIndex, 3);
});

test("a removed line is found by its old line number, not by an added line with the same number", () => {
  const rowIndex = findLastCommentedRowIndex(diffLines, { kind: "removed", startNumber: 2, endNumber: 2 });

  assert.equal(rowIndex, 1);
});

test("a commented line that is no longer in the diff has no row", () => {
  const rowIndex = findLastCommentedRowIndex(diffLines, { kind: "added", startNumber: 9, endNumber: 9 });

  assert.equal(rowIndex, -1);
});

function messageWithText(text: string): ReviewMessage {
  return { author: "claude", text, attachments: [], createdAt: new Date(), isPending: false };
}

function requestFor(startNumber: number, endNumber: number, expectedCode: string[], suggestion: string) {
  const line = { kind: "added" as const, startNumber, endNumber };
  return { line, expectedCode, suggestion };
}

test("finds the suggested code in a message", () => {
  const messages = [messageWithText("Use this:\n```suggestion\nconst a = 1;\nconst b = 2;\n```\nOk?")];

  assert.equal(findSuggestion(messages), "const a = 1;\nconst b = 2;");
});

test("an empty suggestion block suggests removing the lines", () => {
  assert.equal(findSuggestion([messageWithText("```suggestion\n```")]), "");
});

test("the latest message with a suggestion wins", () => {
  const messages = [
    messageWithText("```suggestion\nold\n```"),
    messageWithText("```suggestion\nnew\n```"),
    messageWithText("Thanks"),
  ];

  assert.equal(findSuggestion(messages), "new");
});

test("a message without a suggestion block has no suggestion", () => {
  assert.equal(findSuggestion([messageWithText("```ts\nconst a = 1;\n```")]), undefined);
});

test("a suggestion replaces the commented lines in the file", () => {
  const fileText = "one\ntwo\nthree\nfour\n";

  const result = applySuggestionToText(fileText, requestFor(2, 3, ["two", "three"], "2\n3\n3.5"));

  assert.equal(result, "one\n2\n3\n3.5\nfour\n");
});

test("an empty suggestion removes the commented lines", () => {
  const result = applySuggestionToText("one\ntwo\nthree", requestFor(2, 2, ["two"], ""));

  assert.equal(result, "one\nthree");
});

test("Windows line endings are kept", () => {
  const result = applySuggestionToText("one\r\ntwo\r\nthree", requestFor(2, 2, ["two\r"], "2"));

  assert.equal(result, "one\r\n2\r\nthree");
});

test("a suggestion is rejected when the file no longer has the commented code", () => {
  assert.throws(() => applySuggestionToText("one\nchanged", requestFor(2, 2, ["two"], "2")), /file changed/);
});

test("a valid suggestion request is accepted", () => {
  const request: SuggestionRequest = requestFor(1, 2, ["a", "b"], "c");

  assert.deepEqual(validateSuggestionRequest(request), request);
});

test("finds the code of a commented unchanged line by its new line number", () => {
  const code = findCommentedCode(diffLines, { kind: "context", startNumber: 1, endNumber: 1 });

  assert.deepEqual(code, ["keep"]);
});

test("finds the row of a commented unchanged line", () => {
  const rowIndex = findLastCommentedRowIndex(diffLines, { kind: "context", startNumber: 1, endNumber: 1 });

  assert.equal(rowIndex, 0);
});

test("a suggestion request for unchanged lines is accepted", () => {
  const request = { ...requestFor(1, 1, ["a"], "b"), line: { kind: "context", startNumber: 1, endNumber: 1 } };

  assert.deepEqual(validateSuggestionRequest(request), request);
});

test("a suggestion request for removed lines is rejected", () => {
  const request = { ...requestFor(1, 1, ["a"], "b"), line: { kind: "removed", startNumber: 1, endNumber: 1 } };

  assert.throws(() => validateSuggestionRequest(request), /not valid/);
});

test("a suggestion request with a reversed line range is rejected", () => {
  assert.throws(() => validateSuggestionRequest(requestFor(3, 2, ["a"], "b")), /not valid/);
});

test("a suggestion in Claude's latest answer is open", () => {
  const answer = messageWithText("```suggestion\nnew\n```");

  assert.deepEqual(findOpenChanges([answer]), { suggestion: "new", fileEdits: [], deletedPaths: [] });
});

test("file edits in Claude's latest answer are open without a suggestion", () => {
  const answer = messageWithText("```edit a.ts\n<<<<<<< old\nx\n=======\ny\n>>>>>>> new\n```");

  const changes = findOpenChanges([answer]);

  assert.equal(changes?.suggestion, undefined);
  assert.deepEqual(changes?.fileEdits, [{ path: "a.ts", oldText: "x", newText: "y" }]);
});

test("a file deletion in Claude's latest answer is open and can be applied from any comment", () => {
  const answer = messageWithText("```delete a.ts\n```");

  const changes = findOpenChanges([answer]);

  assert.deepEqual(changes?.deletedPaths, ["a.ts"]);
  assert.equal(canApplyChanges({ path: "b.ts" }, changes!), true);
});

test("an answer without a suggestion or file edits has no open changes", () => {
  assert.equal(findOpenChanges([messageWithText("no change needed")]), undefined);
});

test("file edits can be applied from any comment, a suggestion only from an added line", () => {
  const edit = { path: "a.ts", oldText: "x", newText: "y" };
  const addedLine: CommentTarget = { path: "a.ts", line: { kind: "added", startNumber: 1, endNumber: 1 } };
  const removedLine: CommentTarget = { path: "a.ts", line: { kind: "removed", startNumber: 1, endNumber: 1 } };

  assert.equal(canApplyChanges(addedLine, { suggestion: "z", fileEdits: [], deletedPaths: [] }), true);
  assert.equal(canApplyChanges(removedLine, { suggestion: "z", fileEdits: [], deletedPaths: [] }), false);
  assert.equal(canApplyChanges(removedLine, { suggestion: "z", fileEdits: [edit], deletedPaths: [] }), true);
  assert.equal(canApplyChanges({ path: "a.ts" }, { fileEdits: [edit], deletedPaths: [] }), true);
});

test("an accepted or rejected suggestion is no longer open", () => {
  const accepted = { ...messageWithText("```suggestion\nnew\n```"), suggestionStatus: "accepted" as const };
  const rejected = { ...accepted, suggestionStatus: "rejected" as const };

  assert.equal(findOpenChanges([accepted]), undefined);
  assert.equal(findOpenChanges([rejected]), undefined);
});

test("lists only the threads that have an open suggestion", () => {
  const withSuggestion = messageWithText("```suggestion\nnew\n```");
  const withoutSuggestion = messageWithText("no change needed");
  const firstTarget: CommentTarget = { path: "a.ts" };
  const secondTarget: CommentTarget = { path: "b.ts" };

  const openSuggestions = listOpenSuggestions([
    { target: firstTarget, messages: [withoutSuggestion], isOutdated: false },
    { target: secondTarget, messages: [withSuggestion], isOutdated: false },
  ]);

  assert.deepEqual(openSuggestions, [{ target: secondTarget, changes: { suggestion: "new", fileEdits: [], deletedPaths: [] } }]);
});
