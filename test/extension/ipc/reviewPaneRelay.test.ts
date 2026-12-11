import assert from "node:assert/strict";
import { test } from "node:test";
import type { ReviewPaneCommand, ReviewPaneSnapshot } from "../../../src/common/ipc/reviewPaneMessages";
import { ReviewPaneRelay } from "../../../src/extension/ipc/reviewPaneRelay";

const SNAPSHOT: ReviewPaneSnapshot = { threads: [], claudeStatus: undefined, claudeSteps: [], autoSendDelaySeconds: undefined };
const COMMAND: ReviewPaneCommand = { kind: "send", generalComment: "" };

test("a published review is kept for a pane that opens later", () => {
  const relay = new ReviewPaneRelay();

  relay.publish(SNAPSHOT);

  assert.equal(relay.getSnapshot(), SNAPSHOT);
});

test("a published review is shown in the connected pane", () => {
  const relay = new ReviewPaneRelay();
  const shown: unknown[] = [];
  relay.connectPane((snapshot) => shown.push(snapshot));

  relay.publish(SNAPSHOT);

  assert.deepEqual(shown, [SNAPSHOT]);
});

test("a command goes to the connected panel", () => {
  const relay = new ReviewPaneRelay();
  const received: ReviewPaneCommand[] = [];
  relay.connectPanel((command) => received.push(command));

  relay.runCommand(COMMAND);

  assert.deepEqual(received, [COMMAND]);
});

test("a command without an open panel is dropped", () => {
  const relay = new ReviewPaneRelay();

  assert.doesNotThrow(() => relay.runCommand(COMMAND));
});

test("closing the panel clears the review", () => {
  const relay = new ReviewPaneRelay();
  const runCommand = () => {};
  relay.connectPanel(runCommand);
  relay.publish(SNAPSHOT);

  relay.disconnectPanel(runCommand);

  assert.equal(relay.getSnapshot(), undefined);
});

test("closing an older panel keeps the review of the newer one", () => {
  const relay = new ReviewPaneRelay();
  const olderPanel = () => {};
  relay.connectPanel(olderPanel);
  relay.connectPanel(() => {});
  relay.publish(SNAPSHOT);

  relay.disconnectPanel(olderPanel);

  assert.equal(relay.getSnapshot(), SNAPSHOT);
});
