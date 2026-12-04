import type { ClaudeAccount } from "../reviewerApi";

export function parseClaudeAuthStatus(output: string): ClaudeAccount {
  const status = JSON.parse(output) as { loggedIn?: unknown; email?: unknown };
  if (typeof status.loggedIn !== "boolean") {
    throw new Error(`Unexpected output from "claude auth status": ${output}`);
  }
  const email = typeof status.email === "string" ? status.email : undefined;
  return { isLoggedIn: status.loggedIn, email };
}
