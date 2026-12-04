import assert from "node:assert/strict";
import { test } from "node:test";
import { parseClaudeUsage } from "../../../src/common/claude/claudeUsage";

const SUBSCRIPTION_OUTPUT = `You are currently using your subscription to power your Claude Code usage

Current session: 33% used · resets Dec 4, 8pm (Europe/Amsterdam)
Current week (all models): 55% used · resets Dec 6, 5am (Europe/Amsterdam)

What's contributing to your usage?
Last 24h · 1287 requests · 62 sessions
  32%  See what fills your context · run /context
`;

test("every limit line becomes a usage limit", () => {
  const limits = parseClaudeUsage(SUBSCRIPTION_OUTPUT);

  assert.deepEqual(limits, [
    { name: "Session", percentageUsed: 33, resetsAt: "Dec 4, 8pm (Europe/Amsterdam)" },
    { name: "Week (all models)", percentageUsed: 55, resetsAt: "Dec 6, 5am (Europe/Amsterdam)" },
  ]);
});

test("a limit without a reset time has no reset time", () => {
  const limits = parseClaudeUsage("Current week (Opus): 0% used");

  assert.deepEqual(limits, [{ name: "Week (Opus)", percentageUsed: 0, resetsAt: undefined }]);
});

test("output without limits gives an empty list", () => {
  const limits = parseClaudeUsage("You are currently using an API key.\n");

  assert.deepEqual(limits, []);
});
