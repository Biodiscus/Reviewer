import assert from "node:assert/strict";
import { test } from "node:test";
import { parseClaudeAuthStatus } from "../../../src/common/claude/claudeAccount";

test("a logged in status carries the email address", () => {
  const output = JSON.stringify({ loggedIn: true, authMethod: "claude.ai", email: "robin@example.com" });

  const account = parseClaudeAuthStatus(output);

  assert.deepEqual(account, { isLoggedIn: true, email: "robin@example.com" });
});

test("a logged out status has no email address", () => {
  const output = JSON.stringify({ loggedIn: false, authMethod: "none" });

  const account = parseClaudeAuthStatus(output);

  assert.deepEqual(account, { isLoggedIn: false, email: undefined });
});

test("output without a login flag is rejected", () => {
  assert.throws(() => parseClaudeAuthStatus("{}"), /Unexpected output/);
});

test("output that is not JSON is rejected", () => {
  assert.throws(() => parseClaudeAuthStatus("not json"));
});
