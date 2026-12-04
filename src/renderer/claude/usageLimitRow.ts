import type { ClaudeUsageLimit } from "../../common/reviewerApi";
import { createSpan } from "../ui/dom.js";

const MAXIMUM_PERCENTAGE = 100;

export function createUsageLimitRow(limit: ClaudeUsageLimit): HTMLElement {
  const fill = document.createElement("div");
  fill.className = "usage-limit-fill";
  fill.style.width = `${Math.min(limit.percentageUsed, MAXIMUM_PERCENTAGE)}%`;

  const bar = document.createElement("div");
  bar.className = "usage-limit-bar";
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-label", limit.name);
  bar.setAttribute("aria-valuenow", String(limit.percentageUsed));
  bar.append(fill);

  const heading = document.createElement("div");
  heading.className = "usage-limit-heading";
  heading.append(limit.name, createSpan("usage-limit-summary", describeLimit(limit)));

  const row = document.createElement("div");
  row.className = "usage-limit";
  row.append(heading, bar);
  return row;
}

function describeLimit(limit: ClaudeUsageLimit): string {
  const used = `${limit.percentageUsed}% used`;
  return limit.resetsAt ? `${used} · resets ${limit.resetsAt}` : used;
}
