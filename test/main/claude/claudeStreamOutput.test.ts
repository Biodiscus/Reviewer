import assert from "node:assert/strict";
import { test } from "node:test";
import type { ClaudeStep } from "../../../src/common/reviewerApi";
import { ClaudeStreamOutput } from "../../../src/main/claude/claudeStreamOutput";

const toolLine = JSON.stringify({
  type: "assistant",
  message: { content: [{ type: "tool_use", name: "Read", input: { file_path: "src/main.ts" } }] },
});
const resultLine = JSON.stringify({ type: "result", structured_output: { replies: [] } });

test("a step line is reported as a step", () => {
  const steps: ClaudeStep[] = [];
  const output = new ClaudeStreamOutput((step) => steps.push(step));

  output.addLine(toolLine);

  assert.deepEqual(steps, [{ kind: "tool", text: "Read src/main.ts" }]);
});

test("the result line is kept and not reported as a step", () => {
  const steps: ClaudeStep[] = [];
  const output = new ClaudeStreamOutput((step) => steps.push(step));

  output.addLine(resultLine);

  assert.equal(output.resultLine, resultLine);
  assert.deepEqual(steps, []);
});

test("asking for the result before it arrived fails", () => {
  const output = new ClaudeStreamOutput(() => {});

  assert.throws(() => output.resultLine, /without sending a result/);
});
