import type { ClaudeUsageLimit } from "../reviewerApi";

const LIMIT_LINE = /^Current (.+?): (\d+)% used(?: · resets (.+))?$/;

export function parseClaudeUsage(output: string): ClaudeUsageLimit[] {
  const limits: ClaudeUsageLimit[] = [];
  for (const line of output.split("\n")) {
    const match = LIMIT_LINE.exec(line.trim());
    if (match) {
      const [, name, percentageUsed, resetsAt] = match;
      limits.push({ name: capitalize(name), percentageUsed: Number(percentageUsed), resetsAt });
    }
  }
  return limits;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
