import assert from "node:assert/strict";
import { test } from "node:test";
import type { ClaudeAccount, ReviewerApi } from "../../../src/common/reviewerApi";
import { createClaudeAccountSection } from "../../../src/renderer/claude/claudeAccountSection.js";
import { settle } from "../support/dom.js";
import { createFakeReviewerApi } from "../support/fakeReviewerApi.js";

const LOGGED_IN: ClaudeAccount = { isLoggedIn: true, email: "robin@example.com" };
const LOGGED_OUT: ClaudeAccount = { isLoggedIn: false };

async function openSection(overrides: Partial<ReviewerApi>): Promise<HTMLElement> {
  const section = createClaudeAccountSection(createFakeReviewerApi(overrides));
  document.body.append(section);
  await settle();
  return section;
}

function findButton(section: HTMLElement, label: string): HTMLButtonElement {
  return section.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
}

test("a logged in account shows its email, its limits and a log out button", async () => {
  const section = await openSection({
    getClaudeAccount: async () => LOGGED_IN,
    getClaudeUsageLimits: async () => [{ name: "Session", percentageUsed: 10 }],
  });

  assert.equal(section.querySelector(".badge")!.textContent, "Logged in");
  assert.equal(section.querySelector(".claude-account-detail")!.textContent, "robin@example.com");
  assert.equal(section.querySelectorAll(".usage-limit").length, 1);
  assert.equal(findButton(section, "Log out").hidden, false);
  assert.equal(findButton(section, "Log in with your Claude account").hidden, true);
});

test("a logged out account offers to log in and shows no limits", async () => {
  const section = await openSection({ getClaudeAccount: async () => LOGGED_OUT });

  assert.equal(section.querySelector(".badge")!.textContent, "Not logged in");
  assert.equal(findButton(section, "Log in with your Claude account").hidden, false);
  assert.equal(findButton(section, "Log out").hidden, true);
  assert.equal(section.querySelector(".claude-usage")!.children.length, 0);
});

test("logging in shows the account that comes back", async () => {
  const section = await openSection({
    getClaudeAccount: async () => LOGGED_OUT,
    loginToClaude: async () => LOGGED_IN,
  });

  findButton(section, "Log in with your Claude account").click();
  await settle();

  assert.equal(section.querySelector(".badge")!.textContent, "Logged in");
});

test("logging out shows the logged out state", async () => {
  const section = await openSection({
    getClaudeAccount: async () => LOGGED_IN,
    logoutOfClaude: async () => LOGGED_OUT,
  });

  findButton(section, "Log out").click();
  await settle();

  assert.equal(section.querySelector(".badge")!.textContent, "Not logged in");
  assert.equal(section.querySelector(".claude-usage")!.children.length, 0);
});

test("a failed login shows the error and lets the user try again", async () => {
  const section = await openSection({
    getClaudeAccount: async () => LOGGED_OUT,
    loginToClaude: async () => {
      throw new Error("Login was cancelled");
    },
  });

  findButton(section, "Log in with your Claude account").click();
  await settle();

  assert.equal(section.querySelector(".claude-account-error")!.textContent, "Login was cancelled");
  assert.equal(findButton(section, "Log in with your Claude account").disabled, false);
});

test("limits that cannot be loaded say why", async () => {
  const section = await openSection({
    getClaudeAccount: async () => LOGGED_IN,
    getClaudeUsageLimits: async () => {
      throw new Error("offline");
    },
  });

  assert.equal(section.querySelector(".claude-usage")!.textContent, "Could not load the limits: offline");
});
