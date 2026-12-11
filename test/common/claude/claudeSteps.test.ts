import assert from "node:assert/strict";
import { test } from "node:test";
import { describeClaudeSteps } from "../../../src/common/claude/claudeSteps";

function assistantLine(...content: object[]): string {
  return JSON.stringify({ type: "assistant", message: { content } });
}

function toolResultLine(content: string | object[]): string {
  return JSON.stringify({ type: "user", message: { content: [{ type: "tool_result", content }] } });
}

test("a tool call is described by its name and what it works on", () => {
  const line = assistantLine({ type: "tool_use", name: "Read", input: { file_path: "src/main.ts" } });

  assert.deepEqual(describeClaudeSteps(line), [{ kind: "tool", text: "Read src/main.ts" }]);
});

test("a command is described by its description and the command itself", () => {
  const input = { description: "Show the test", command: "cat test/app.test.ts" };
  const line = assistantLine({ type: "tool_use", name: "Bash", input });

  assert.deepEqual(describeClaudeSteps(line), [{ kind: "tool", text: "Bash Show the test cat test/app.test.ts" }]);
});

test("a tool call without known details is described by its name", () => {
  const line = assistantLine({ type: "tool_use", name: "TodoWrite", input: { todos: [] } });

  assert.deepEqual(describeClaudeSteps(line), [{ kind: "tool", text: "TodoWrite" }]);
});

test("written text is a step", () => {
  const line = assistantLine({ type: "text", text: "  Checking the thread.\n" });

  assert.deepEqual(describeClaudeSteps(line), [{ kind: "text", text: "Checking the thread." }]);
});

test("every block of a message is a step", () => {
  const line = assistantLine({ type: "text", text: "Looking" }, { type: "tool_use", name: "Grep", input: { pattern: "todo" } });

  assert.deepEqual(describeClaudeSteps(line), [
    { kind: "text", text: "Looking" },
    { kind: "tool", text: "Grep todo" },
  ]);
});

test("thinking is a step", () => {
  const line = assistantLine({ type: "thinking", thinking: "The thread asks about naming." });

  assert.deepEqual(describeClaudeSteps(line), [{ kind: "thinking", text: "The thread asks about naming." }]);
});

test("empty thinking and the final structured answer are not steps", () => {
  const thinking = assistantLine({ type: "thinking", thinking: "" });
  const answer = assistantLine({ type: "tool_use", name: "StructuredOutput", input: { replies: [] } });

  assert.deepEqual(describeClaudeSteps(thinking), []);
  assert.deepEqual(describeClaudeSteps(answer), []);
});

test("a tool result given as text is a step", () => {
  assert.deepEqual(describeClaudeSteps(toolResultLine("file contents")), [{ kind: "toolResult", text: "file contents" }]);
});

test("a tool result given as parts is joined into one step", () => {
  const line = toolResultLine([
    { type: "text", text: "first" },
    { type: "text", text: "second" },
  ]);

  assert.deepEqual(describeClaudeSteps(line), [{ kind: "toolResult", text: "first\nsecond" }]);
});

test("a long tool result is cut short", () => {
  const [step] = describeClaudeSteps(toolResultLine("a".repeat(5000)));

  assert.equal(step.text.length, 1001);
  assert.ok(step.text.endsWith("…"));
});

test("messages that are neither from Claude nor tool results are not steps", () => {
  assert.deepEqual(describeClaudeSteps(JSON.stringify({ type: "system", subtype: "init" })), []);
});
