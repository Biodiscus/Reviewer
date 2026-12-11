import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { act } from "preact/test-utils";
import type { ReviewPaneSnapshot } from "../../../src/common/ipc/reviewPaneMessages";
import { h, signal } from "../../../src/renderer/vendor/preact.js";
import { createCommandSender } from "../../../src/renderer/vscode/reviewPaneCommands.js";
import { StandaloneReviewPane } from "../../../src/renderer/vscode/standaloneReviewPane.js";
import { mount, settle } from "../support/dom.js";

const SNAPSHOT: ReviewPaneSnapshot = {
  threads: [
    {
      target: { path: "src/app.ts" },
      messages: [{ author: "user", text: "Why?", attachments: [], createdAt: new Date(), isPending: true }],
      isOutdated: false,
    },
  ],
  claudeStatus: undefined,
  claudeSteps: [],
  autoSendDelaySeconds: undefined,
};

test("without a review the pane shows no reviews", () => {
  const container = mount(<StandaloneReviewPane snapshot={signal(undefined)} actions={createCommandSender(() => {})} />);

  assert.equal(container.querySelector("h2")!.textContent, "0 review(s)");
});

test("the reviews of the snapshot are listed and follow the next snapshot", async () => {
  const snapshot = signal<ReviewPaneSnapshot | undefined>(SNAPSHOT);
  const container = mount(<StandaloneReviewPane snapshot={snapshot} actions={createCommandSender(() => {})} />);
  assert.equal(container.querySelectorAll(".review-pane li").length, 1);

  snapshot.value = { ...SNAPSHOT, threads: [] };
  await settle();

  assert.equal(container.querySelectorAll(".review-pane li").length, 0);
});

test("sending the review from the pane becomes a command with the general comment", async () => {
  const commands: unknown[] = [];
  const container = mount(<StandaloneReviewPane snapshot={signal(SNAPSHOT)} actions={createCommandSender((command) => commands.push(command))} />);

  container.querySelector<HTMLElement>('[aria-label="Send review to Claude"]')!.click();
  await settle();
  const textarea = container.querySelector("textarea")!;
  textarea.value = "Focus on errors";
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
  container.querySelector<HTMLElement>('[aria-label="Send"]')!.click();

  assert.deepEqual(commands, [{ kind: "send", generalComment: "Focus on errors" }]);
});

test("the pane counts down to an automatic send when the snapshot has a delay", () => {
  const snapshot = signal<ReviewPaneSnapshot | undefined>({ ...SNAPSHOT, autoSendDelaySeconds: 5 });
  const container = mount(<StandaloneReviewPane snapshot={snapshot} actions={createCommandSender(() => {})} />);
  mock.timers.enable({ apis: ["setInterval"] });

  act(() => container.querySelector<HTMLElement>('[aria-label="Send review to Claude"]')!.click());
  const countdown = container.querySelector(".auto-send-countdown")!.textContent;
  mock.timers.reset();

  assert.equal(countdown, "sending in 5s");
});
