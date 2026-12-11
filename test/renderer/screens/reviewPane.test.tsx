import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { act } from "preact/test-utils";
import type { ReviewReply, Settings } from "../../../src/common/reviewerApi";
import { DEFAULT_SETTINGS } from "../../../src/common/settings/settings";
import type { ProjectModel } from "../../../src/renderer/screens/projectModel.js";
import { ReviewPane } from "../../../src/renderer/screens/reviewPane.js";
import { loadLanguage } from "../../../src/renderer/review/syntaxHighlight.js";
import { h } from "../../../src/renderer/vendor/preact.js";
import { mount, settle } from "../support/dom.js";
import { addComment, ADDED_LINE_TARGET, FILE_TARGET, loadProjectModel } from "../support/project.js";

const SUGGESTION_REPLY = "Try this:\n```suggestion\nconst count = 3;\n```";

async function mountPane(replies: ReviewReply[] = []) {
  const submitReview = mock.fn(async (_projectPath: string, _prompt: string) => replies);
  const { model } = await loadProjectModel({ submitReview });
  const container = mount(<ReviewPane model={model} />);
  return { container, model, submitReview };
}

async function click(container: HTMLElement, label: string): Promise<void> {
  container.querySelector<HTMLElement>(`[aria-label="${label}"]`)!.click();
  await settle();
}

beforeEach(() => {
  document.body.replaceChildren();
});

test("the header counts the threads", async () => {
  const { container, model } = await mountPane();
  assert.equal(container.querySelector("h2")!.textContent, "0 review(s)");

  await addComment(model, FILE_TARGET, "One");
  await addComment(model, ADDED_LINE_TARGET, "Two");
  await settle();

  assert.equal(container.querySelector("h2")!.textContent, "2 review(s)");
});

test("a thread is listed with its location and the number of replies", async () => {
  const { container, model } = await mountPane();
  await addComment(model, ADDED_LINE_TARGET, "Why?");

  await settle();

  assert.equal(container.querySelector(".review-pane-path")!.textContent, "src/app.ts:2");
  assert.ok(container.querySelector('[aria-label="Replies: 0. Go to this thread"]'));
});

test("going to a thread asks the project to reveal it", async () => {
  const { container, model } = await mountPane();
  await addComment(model, ADDED_LINE_TARGET, "Why?");
  await settle();

  await click(container, "Replies: 0. Go to this thread");

  assert.deepEqual(model.revealRequest.value, { kind: "thread", target: ADDED_LINE_TARGET });
});

async function openSendPopover(container: HTMLElement, model: ProjectModel): Promise<void> {
  await addComment(model, FILE_TARGET, "Why?");
  await settle();
  await click(container, "Send review to Claude");
}

async function writeGeneralComment(container: HTMLElement, text: string): Promise<void> {
  const textarea = container.querySelector("textarea")!;
  textarea.value = text;
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
}

test("the send button opens a popover and does not submit yet", async () => {
  const { container, model, submitReview } = await mountPane();

  await openSendPopover(container, model);

  assert.ok(container.querySelector(".send-popover"));
  assert.equal(submitReview.mock.callCount(), 0);
});

test("sending with a general comment puts it in the prompt as its own thread", async () => {
  const { container, model, submitReview } = await mountPane();
  await openSendPopover(container, model);
  await writeGeneralComment(container, "Focus on the error handling");

  await click(container, "Send");

  const [, prompt] = submitReview.mock.calls[0].arguments;
  assert.match(prompt, /## Thread \d: General comment\n\nReviewer: Focus on the error handling/);
  assert.equal(container.querySelector(".send-popover"), null);
});

test("sending without a general comment sends only the written comments", async () => {
  const { container, model, submitReview } = await mountPane();
  await openSendPopover(container, model);

  await click(container, "Send");

  const [, prompt] = submitReview.mock.calls[0].arguments;
  assert.doesNotMatch(prompt, /## Thread \d: General comment/);
});

test("cancelling closes the popover without sending", async () => {
  const { container, model, submitReview } = await mountPane();
  await openSendPopover(container, model);

  await click(container, "Cancel");

  assert.equal(container.querySelector(".send-popover"), null);
  assert.equal(submitReview.mock.callCount(), 0);
});

test("pressing Escape closes the popover", async () => {
  const { container, model } = await mountPane();
  await openSendPopover(container, model);

  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await settle();

  assert.equal(container.querySelector(".send-popover"), null);
});

async function openSendPopoverWithFakeTimers(container: HTMLElement, model: ProjectModel): Promise<void> {
  await addComment(model, FILE_TARGET, "Why?");
  await settle();
  mock.timers.enable({ apis: ["setInterval"] });
  act(() => container.querySelector<HTMLElement>('[aria-label="Send review to Claude"]')!.click());
}

test("the popover sends the review after 10 seconds without activity", async () => {
  const { container, model, submitReview } = await mountPane();
  await openSendPopoverWithFakeTimers(container, model);

  act(() => mock.timers.tick(10_000));
  mock.timers.reset();
  await settle();

  assert.equal(submitReview.mock.callCount(), 1);
  assert.equal(container.querySelector(".send-popover"), null);
});

test("activity does not restart the wait", async () => {
  const { container, model, submitReview } = await mountPane();
  await openSendPopoverWithFakeTimers(container, model);

  act(() => mock.timers.tick(9_000));
  document.dispatchEvent(new Event("pointerdown"));
  act(() => mock.timers.tick(1_000));
  mock.timers.reset();
  await settle();

  assert.equal(submitReview.mock.callCount(), 1);
  assert.equal(container.querySelector(".send-popover"), null);
});

test("the header counts down the seconds until the review is sent", async () => {
  const { container, model } = await mountPane();
  await openSendPopoverWithFakeTimers(container, model);

  act(() => mock.timers.tick(3_000));
  const countdown = container.querySelector(".send-popover .auto-send-countdown")!.textContent;
  mock.timers.reset();

  assert.equal(countdown, "sending in 7s");
});

async function openSendPopoverWithSettings(settings: Partial<Settings>) {
  const submitReview = mock.fn(async (_projectPath: string, _prompt: string) => []);
  const getSettings = async () => ({ ...DEFAULT_SETTINGS, ...settings });
  const { model } = await loadProjectModel({ submitReview, getSettings });
  const container = mount(<ReviewPane model={model} />);
  await openSendPopoverWithFakeTimers(container, model);
  return { container, submitReview };
}

test("the popover waits as many seconds as the settings say", async () => {
  const { container, submitReview } = await openSendPopoverWithSettings({ autoSendDelaySeconds: 3 });

  act(() => mock.timers.tick(2_000));
  const callCountBeforeDelay = submitReview.mock.callCount();
  act(() => mock.timers.tick(1_000));
  mock.timers.reset();
  await settle();

  assert.equal(callCountBeforeDelay, 0);
  assert.equal(submitReview.mock.callCount(), 1);
  assert.equal(container.querySelector(".send-popover"), null);
});

test("with auto send turned off the popover shows no countdown and never sends", async () => {
  const { container, submitReview } = await openSendPopoverWithSettings({ autoSendReview: false });

  act(() => mock.timers.tick(60_000));
  mock.timers.reset();
  await settle();

  assert.equal(container.querySelector(".auto-send-countdown"), null);
  assert.equal(submitReview.mock.callCount(), 0);
});

test("typing a general comment stops the automatic send", async () => {
  const { container, model, submitReview } = await mountPane();
  await openSendPopoverWithFakeTimers(container, model);

  await writeGeneralComment(container, "Focus on the error handling");
  act(() => mock.timers.tick(60_000));
  mock.timers.reset();
  await settle();

  assert.equal(submitReview.mock.callCount(), 0);
  assert.equal(container.querySelector(".auto-send-countdown"), null);
  assert.ok(container.querySelector(".send-popover"));
});

test("discarding the review asks for confirmation and removes the threads", async () => {
  const { container, model } = await mountPane();
  await addComment(model, FILE_TARGET, "Why?");
  await settle();

  await click(container, "Discard review");
  await settle();

  assert.equal(model.review.comments.count, 0);
});

test("the thread menu offers go to, edit and delete", async () => {
  const { container, model } = await mountPane();
  await addComment(model, FILE_TARGET, "Why?");
  await settle();

  await click(container, "More actions");

  const labels = [...document.querySelectorAll(".context-menu [role=menuitem]")].map((item) => item.textContent);
  assert.deepEqual(labels, ["Go to comment", "Edit", "Delete"]);
});

test("deleting from the thread menu removes the thread", async () => {
  const { container, model } = await mountPane();
  await addComment(model, FILE_TARGET, "Why?");
  await settle();
  await click(container, "More actions");

  const deleteItem = [...document.querySelectorAll<HTMLElement>(".context-menu [role=menuitem]")].at(-1)!;
  deleteItem.click();

  assert.equal(model.review.comments.count, 0);
  document.querySelector(".context-menu")?.remove();
});

test("editing from the thread menu opens a reply draft for the thread", async () => {
  const { container, model } = await mountPane();
  await addComment(model, FILE_TARGET, "Why?");
  await settle();
  await click(container, "More actions");

  document.querySelectorAll<HTMLElement>(".context-menu [role=menuitem]")[1].click();

  assert.equal(model.drafts.value.has("src/app.ts"), true);
});

test("a thread answered with a suggestion shows the apply and reject buttons", async () => {
  const { container, model } = await mountPane([{ threadNumber: 1, text: SUGGESTION_REPLY }]);
  await addComment(model, ADDED_LINE_TARGET, "Better?");
  await model.submitReview();

  await settle();

  assert.ok(container.querySelector('[aria-label="Apply the suggestion"]'));
  assert.ok(container.querySelector('[aria-label="Reject the suggestion"]'));
  assert.equal(container.querySelector(".badge")!.textContent, "Claude replied");
});

test("rejecting a suggestion from the pane starts a rejection draft", async () => {
  const { container, model } = await mountPane([{ threadNumber: 1, text: SUGGESTION_REPLY }]);
  await addComment(model, ADDED_LINE_TARGET, "Better?");
  await model.submitReview();
  await settle();

  await click(container, "Reject the suggestion");

  assert.equal(model.drafts.value.size, 1);
});

test("a waiting review shows the last thing Claude did", async () => {
  const { container, model } = await mountPane();
  model.claudeStatus.value = { kind: "waiting" };
  model.addClaudeStep({ kind: "thinking", text: "hmm" });
  model.addClaudeStep({ kind: "tool", text: "Read src/app.ts" });

  await settle();

  assert.equal(container.querySelector(".claude-last-step")!.textContent, "Read src/app.ts");
  assert.ok(container.querySelector(".spinner"));
});

test("a waiting review without steps says Claude is reading", async () => {
  const { container, model } = await mountPane();
  model.claudeStatus.value = { kind: "waiting" };

  await settle();

  assert.equal(container.querySelector(".claude-last-step")!.textContent, "Claude is reading your review…");
});

test("a tool step shows the tool name as a badge before what it works on", async () => {
  const { container, model } = await mountPane();
  model.claudeStatus.value = { kind: "waiting" };
  model.addClaudeStep({ kind: "tool", text: "Read src/app.ts" });

  await settle();

  const step = container.querySelector(".claude-steps li")!;
  assert.equal(step.querySelector(".badge")!.textContent, "Read");
  assert.equal(step.textContent, "Read src/app.ts");
});

test("the steps dialog says whether Claude is still working or done", async () => {
  const { container, model } = await mountPane();
  model.claudeStatus.value = { kind: "waiting" };
  await settle();
  assert.equal(container.querySelector(".claude-run-state")!.textContent, "Working…");

  model.claudeStatus.value = { kind: "done" };
  await settle();

  assert.equal(container.querySelector(".claude-run-state")!.textContent, "Done");
});

test("all steps are listed newest first in the steps dialog", async () => {
  const { container, model } = await mountPane();
  model.claudeStatus.value = { kind: "waiting" };
  model.addClaudeStep({ kind: "text", text: "First" });
  model.addClaudeStep({ kind: "toolResult", text: "Second" });

  await settle();

  assert.deepEqual(
    [...container.querySelectorAll(".claude-steps li")].map((step) => step.textContent),
    ["Second", "First"],
  );
});

test("a step starts collapsed and expands and collapses with its chevron", async () => {
  const { container, model } = await mountPane();
  model.claudeStatus.value = { kind: "waiting" };
  model.addClaudeStep({ kind: "toolResult", text: "line 1\nline 2\nline 3\nline 4" });
  await settle();
  const step = container.querySelector(".claude-steps li")!;
  assert.equal(step.classList.contains("collapsed"), true);

  await click(container, "Expand this step");
  assert.equal(step.classList.contains("collapsed"), false);

  await click(container, "Collapse this step");
  assert.equal(step.classList.contains("collapsed"), true);
});

test("the result of reading a file is shown in syntax colours", async () => {
  const { container, model } = await mountPane();
  model.claudeStatus.value = { kind: "waiting" };
  model.addClaudeStep({ kind: "tool", text: "Read src/app.ts" });
  model.addClaudeStep({ kind: "toolResult", text: "const answer = 42;" });

  await loadLanguage("ts");
  await settle();

  const result = container.querySelector(".claude-step-toolResult")!;
  assert.notEqual(result.querySelector(".token"), null);
  assert.equal(result.textContent, "const answer = 42;");
});

test("the steps dialog opens from the progress message", async () => {
  const { container, model } = await mountPane();
  model.claudeStatus.value = { kind: "waiting" };
  await settle();

  await click(container, "Show all steps");

  assert.equal(container.querySelector<HTMLDialogElement>("dialog.claude-steps")!.open, true);
});

test("a failed review shows its error", async () => {
  const { container, model } = await mountPane();
  model.claudeStatus.value = { kind: "failed", message: "Claude is not logged in" };

  await settle();

  assert.equal(container.querySelector(".claude-status-error")!.textContent, "Claude is not logged in");
});

test("without a review in progress there is no status message", async () => {
  const { container } = await mountPane();

  assert.equal(container.querySelector(".claude-status")!.textContent, "");
});
