import type { ClaudeAccount, ReviewerApi } from "../../common/reviewerApi";
import { createIconButton } from "../ui/icon.js";
import { createUsageLimitRow } from "./usageLimitRow.js";

const INTRODUCTION = "Log in with your Claude account to let Reviewer use Claude.";

export function createClaudeAccountSection(reviewerApi: ReviewerApi): HTMLElement {
  const introduction = document.createElement("p");
  introduction.className = "settings-description";
  introduction.textContent = INTRODUCTION;

  const badge = document.createElement("span");
  const detail = document.createElement("span");
  detail.className = "claude-account-detail";
  const error = document.createElement("p");
  error.className = "claude-account-error";
  const limits = document.createElement("div");
  limits.className = "claude-usage";
  let isLoggedIn = false;

  const loginButton = createIconButton("logIn", "Log in with your Claude account");
  const logoutButton = createIconButton("logOut", "Log out");
  loginButton.append("Log in");
  logoutButton.append("Log out");
  loginButton.type = "button";
  logoutButton.type = "button";
  loginButton.classList.add("primary");
  loginButton.hidden = true;
  logoutButton.hidden = true;

  function showMessage(message: string): void {
    badge.hidden = true;
    detail.textContent = message;
  }

  async function showLimits(): Promise<void> {
    limits.textContent = "Loading limits…";
    try {
      const usageLimits = await reviewerApi.getClaudeUsageLimits();
      if (isLoggedIn) {
        limits.replaceChildren(...usageLimits.map(createUsageLimitRow));
      }
    } catch (limitsError) {
      limits.textContent = `Could not load the limits: ${(limitsError as Error).message}`;
    }
  }

  function showAccount(account: ClaudeAccount): void {
    isLoggedIn = account.isLoggedIn;
    badge.hidden = false;
    badge.className = account.isLoggedIn ? "badge badge-success" : "badge";
    badge.textContent = account.isLoggedIn ? "Logged in" : "Not logged in";
    detail.textContent = account.email ?? "";
    loginButton.hidden = account.isLoggedIn;
    logoutButton.hidden = !account.isLoggedIn;
    if (account.isLoggedIn) {
      showLimits();
    } else {
      limits.replaceChildren();
    }
  }

  async function changeAccount(progressMessage: string, action: () => Promise<ClaudeAccount>): Promise<void> {
    showMessage(progressMessage);
    error.textContent = "";
    loginButton.disabled = true;
    logoutButton.disabled = true;
    try {
      showAccount(await action());
    } catch (actionError) {
      showMessage("");
      error.textContent = (actionError as Error).message;
    } finally {
      loginButton.disabled = false;
      logoutButton.disabled = false;
    }
  }

  loginButton.addEventListener("click", () =>
    changeAccount("Continue the login in your browser…", () => reviewerApi.loginToClaude()),
  );
  logoutButton.addEventListener("click", () => changeAccount("Logging out…", () => reviewerApi.logoutOfClaude()));
  changeAccount("Checking the login…", () => reviewerApi.getClaudeAccount());

  const row = document.createElement("div");
  row.className = "claude-account";
  row.append(badge, detail, loginButton, logoutButton);

  const section = document.createElement("div");
  section.append(introduction, row, error, limits);
  return section;
}
