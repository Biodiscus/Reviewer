import assert from "node:assert/strict";
import { test } from "node:test";
import { buildClaudeModelArguments, DEFAULT_CLAUDE_MODEL } from "../../../src/common/claude/claudeModels";

test("the default model leaves the choice of model to Claude", () => {
  const modelArguments = buildClaudeModelArguments(DEFAULT_CLAUDE_MODEL, "high");

  assert.deepEqual(modelArguments, ["--effort", "high"]);
});

test("a chosen model and effort become command line options", () => {
  const modelArguments = buildClaudeModelArguments("claude-sonnet-5-5", "low");

  assert.deepEqual(modelArguments, ["--model", "claude-sonnet-5-5", "--effort", "low"]);
});
