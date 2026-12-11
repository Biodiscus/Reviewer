import assert from "node:assert/strict";
import { test } from "node:test";
import { describePanelTitle } from "../../../src/common/review/panelTitle";

test("the title is plain while Claude has no status", () => {
  assert.equal(describePanelTitle(undefined), "Reviewer");
});

test("the title says Claude is working while a review is being answered", () => {
  assert.equal(describePanelTitle({ kind: "waiting" }), "Reviewer (working)");
});

test("the title says when Claude is done", () => {
  assert.equal(describePanelTitle({ kind: "done" }), "Reviewer (done)");
});

test("the title says when Claude failed", () => {
  assert.equal(describePanelTitle({ kind: "failed", message: "Claude is not logged in" }), "Reviewer (failed)");
});
