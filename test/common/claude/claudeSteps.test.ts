import assert from "node:assert/strict";
import { test } from "node:test";
import { describeClaudeStep } from "../../../src/common/claude/claudeSteps";

function assistantLine(...content: object[]): string {
  return JSON.stringify({ type: "assistant", message: { content } });
}

test("a tool call is described by its name and what it works on", () => {
  const line = assistantLine({ type: "tool_use", name: "Read", input: { file_path: "src/main.ts" } });

  assert.equal(describeClaudeStep(line), "Read src/main.ts");
});

test("a tool call without known details is described by its name", () => {
  const line = assistantLine({ type: "tool_use", name: "TodoWrite", input: { todos: [] } });

  assert.equal(describeClaudeStep(line), "TodoWrite");
});

test("written text is a step", () => {
  const line = assistantLine({ type: "text", text: "  Checking the thread.\n" });

  assert.equal(describeClaudeStep(line), "Checking the thread.");
});

test("the last step of a message is used", () => {
  const line = assistantLine({ type: "text", text: "Looking" }, { type: "tool_use", name: "Grep", input: { pattern: "todo" } });

  assert.equal(describeClaudeStep(line), "Grep todo");
});

test("thinking and the final structured answer are not steps", () => {
  const thinking = assistantLine({ type: "thinking", thinking: "" });
  const answer = assistantLine({ type: "tool_use", name: "StructuredOutput", input: { replies: [] } });

  assert.equal(describeClaudeStep(thinking), undefined);
  assert.equal(describeClaudeStep(answer), undefined);
});

test("messages that are not from Claude are not steps", () => {
  assert.equal(describeClaudeStep(JSON.stringify({ type: "user", message: { content: [] } })), undefined);
});
