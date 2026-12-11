import assert from "node:assert/strict";
import { mock, test } from "node:test";
import type { CommentTarget } from "../../../src/common/review/reviewComments";
import type { OpenChanges } from "../../../src/common/review/suggestion";
import { SuggestionButtons, SuggestionStatusBadge } from "../../../src/renderer/review/suggestionButtons.js";
import { h } from "../../../src/renderer/vendor/preact.js";
import { mount } from "../support/dom.js";

const ADDED_TARGET: CommentTarget = { path: "a.ts", line: { kind: "added", startNumber: 1, endNumber: 1 } };
const REMOVED_TARGET: CommentTarget = { path: "a.ts", line: { kind: "removed", startNumber: 1, endNumber: 1 } };

const FILE_EDIT = { path: "package.json", oldText: "", newText: "x" };

function mountButtons(target: CommentTarget, changes: OpenChanges = { suggestion: "let x = 2;", fileEdits: [], deletedPaths: [] }) {
  const actions = { apply: mock.fn(), reject: mock.fn() };
  const container = mount(<SuggestionButtons target={target} changes={changes} actions={actions} />);
  return { container, actions };
}

test("applying hands the target and the changes to the apply action", () => {
  const { container, actions } = mountButtons(ADDED_TARGET);

  container.querySelector<HTMLButtonElement>('[aria-label="Apply the suggestion"]')!.click();

  assert.deepEqual(actions.apply.mock.calls[0].arguments, [
    ADDED_TARGET,
    { suggestion: "let x = 2;", fileEdits: [], deletedPaths: [] },
  ]);
});

test("rejecting hands the target to the reject action", () => {
  const { container, actions } = mountButtons(ADDED_TARGET);

  container.querySelector<HTMLButtonElement>('[aria-label="Reject the suggestion"]')!.click();

  assert.deepEqual(actions.reject.mock.calls[0].arguments, [ADDED_TARGET]);
});

test("a suggestion on a removed line can only be rejected", () => {
  const { container } = mountButtons(REMOVED_TARGET);

  assert.equal(container.querySelector('[aria-label="Apply the suggestion"]'), null);
  assert.ok(container.querySelector('[aria-label="Reject the suggestion"]'));
});

test("a suggestion on a whole file can only be rejected", () => {
  const { container } = mountButtons({ path: "a.ts" });

  assert.equal(container.querySelector('[aria-label="Apply the suggestion"]'), null);
});

test("file edits can be applied from a removed line and from a whole file", () => {
  const changes = { fileEdits: [FILE_EDIT], deletedPaths: [] };

  assert.ok(mountButtons(REMOVED_TARGET, changes).container.querySelector('[aria-label="Apply the suggestion"]'));
  assert.ok(mountButtons({ path: "a.ts" }, changes).container.querySelector('[aria-label="Apply the suggestion"]'));
});

test("every thread status has its own badge", () => {
  const labels = (["accepted", "rejected", "answered"] as const).map(
    (status) => mount(<SuggestionStatusBadge status={status} />).textContent,
  );

  assert.deepEqual(labels, ["Accepted", "Rejected", "Claude replied"]);
});
