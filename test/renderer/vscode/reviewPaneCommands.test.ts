import assert from "node:assert/strict";
import { test } from "node:test";
import type { ReviewPaneCommand } from "../../../src/common/ipc/reviewPaneMessages";
import type { ReviewPaneActions } from "../../../src/renderer/screens/reviewPane.js";
import { createCommandSender, runReviewPaneCommand } from "../../../src/renderer/vscode/reviewPaneCommands.js";

const TARGET = { path: "src/app.ts" };
const CHANGES = { suggestion: "const count = 3;", fileEdits: [], deletedPaths: [] };

function createRecordingActions(calls: unknown[][]): ReviewPaneActions {
  return {
    discardReview: () => calls.push(["discardReview"]),
    sendReview: (generalComment) => calls.push(["sendReview", generalComment]),
    showComment: (target) => calls.push(["showComment", target]),
    editComment: (target) => calls.push(["editComment", target]),
    removeThread: (target) => calls.push(["removeThread", target]),
    suggestionActions: {
      apply: (target, changes) => calls.push(["apply", target, changes]),
      reject: (target) => calls.push(["reject", target]),
    },
  };
}

function callEveryAction(actions: ReviewPaneActions): void {
  actions.discardReview();
  actions.sendReview("Focus on errors");
  actions.showComment(TARGET);
  actions.editComment(TARGET);
  actions.removeThread(TARGET);
  actions.suggestionActions.apply(TARGET, CHANGES);
  actions.suggestionActions.reject(TARGET);
}

test("every action of the review pane runs the same action when it arrives as a command", () => {
  const directCalls: unknown[][] = [];
  callEveryAction(createRecordingActions(directCalls));

  const commands: ReviewPaneCommand[] = [];
  callEveryAction(createCommandSender((command) => commands.push(command)));
  const relayedCalls: unknown[][] = [];
  commands.forEach((command) => runReviewPaneCommand(createRecordingActions(relayedCalls), command));

  assert.equal(directCalls.length, 7);
  assert.deepEqual(relayedCalls, directCalls);
});
