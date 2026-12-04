import assert from "node:assert/strict";
import { test } from "node:test";
import { createUsageLimitRow } from "../../../src/renderer/claude/usageLimitRow.js";

test("a limit shows its name, how much is used and when it resets", () => {
  const row = createUsageLimitRow({ name: "Session", percentageUsed: 40, resetsAt: "in 2 hours" });

  assert.equal(row.querySelector(".usage-limit-heading")!.textContent, "Session40% used · resets in 2 hours");
  assert.equal(row.querySelector("[role=progressbar]")!.getAttribute("aria-valuenow"), "40");
  assert.equal(row.querySelector<HTMLElement>(".usage-limit-fill")!.style.width, "40%");
});

test("a limit without a reset time only shows how much is used", () => {
  const row = createUsageLimitRow({ name: "Week", percentageUsed: 5 });

  assert.equal(row.querySelector(".usage-limit-summary")!.textContent, "5% used");
});

test("the bar never grows past full", () => {
  const row = createUsageLimitRow({ name: "Week", percentageUsed: 130 });

  assert.equal(row.querySelector<HTMLElement>(".usage-limit-fill")!.style.width, "100%");
});
