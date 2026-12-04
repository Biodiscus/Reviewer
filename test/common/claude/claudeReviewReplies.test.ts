import assert from "node:assert/strict";
import { test } from "node:test";
import { parseReviewReplies } from "../../../src/common/claude/claudeReviewReplies";

test("reads the replies from the structured output", () => {
  const output = JSON.stringify({
    result: "",
    structured_output: { replies: [{ threadNumber: 2, text: "Done" }] },
  });

  assert.deepEqual(parseReviewReplies(output), [{ threadNumber: 2, text: "Done" }]);
});

test("output without structured replies is rejected", () => {
  assert.throws(() => parseReviewReplies(JSON.stringify({ result: "Sure!" })), /expected format/);
});

test("a reply without a thread number is rejected", () => {
  const output = JSON.stringify({ structured_output: { replies: [{ text: "Done" }] } });

  assert.throws(() => parseReviewReplies(output), /expected format/);
});
