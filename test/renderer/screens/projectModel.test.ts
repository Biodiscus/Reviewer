import assert from "node:assert/strict";
import { mock, test } from "node:test";
import type { Attachment, ReviewReply } from "../../../src/common/reviewerApi";
import { GENERAL_COMMENT_TARGET } from "../../../src/common/review/reviewComments";
import { OVERVIEW_TAB_ID } from "../../../src/renderer/screens/projectModel.js";
import { settle } from "../support/dom.js";
import { addComment, ADDED_LINE_TARGET, CHANGED_FILE, CHANGED_PATH, FILE_TARGET, loadProjectModel, PROJECT_PATH } from "../support/project.js";

const LOG_ATTACHMENT: Attachment = { name: "log.txt", path: "/attachments/log.txt" };

test("a pasted image is sent to the main process as bytes with its type", async () => {
  const { model, api } = await loadProjectModel();
  const image = new File([new Uint8Array([7, 8, 9])], "photo.jpg", { type: "image/jpeg" });

  const savedPath = await model.savePastedImage(image);

  assert.equal(savedPath, "/attachments/pasted-1.png");
  assert.deepEqual(api.savedImages, [{ bytes: new Uint8Array([7, 8, 9]), mimeType: "image/jpeg" }]);
});

test("a rejected pasted image passes the reason on to the caller", async () => {
  const { model } = await loadProjectModel({
    savePastedImage: async () => {
      throw new Error("Rejected pasted image that is empty or too large");
    },
  });

  await assert.rejects(model.savePastedImage(new File([new Uint8Array([1])], "a.png", { type: "image/png" })), /too large/);
});

test("chosen attachments come from the main process", async () => {
  const { model } = await loadProjectModel({ chooseAttachments: async () => [LOG_ATTACHMENT] });

  assert.deepEqual(await model.chooseAttachments(), [LOG_ATTACHMENT]);
});

test("a new draft starts empty", async () => {
  const { model } = await loadProjectModel();

  model.openEditor(FILE_TARGET);

  const draft = model.drafts.value.get(CHANGED_PATH)!;
  assert.equal(draft.text.value, "");
  assert.deepEqual(draft.attachments.value, []);
});

test("saving a draft stores the text and attachments as a pending message", async () => {
  const { model } = await loadProjectModel();
  model.openEditor(ADDED_LINE_TARGET);
  const draft = [...model.drafts.value.values()][0];
  draft.text.value = "Why 2?";
  draft.attachments.value = [LOG_ATTACHMENT];

  model.saveDraft(ADDED_LINE_TARGET);

  const [message] = model.review.comments.getMessages(ADDED_LINE_TARGET);
  assert.equal(message.text, "Why 2?");
  assert.deepEqual(message.attachments, [LOG_ATTACHMENT]);
  assert.equal(message.isPending, true);
  assert.equal(model.drafts.value.size, 0);
});

test("editing a message opens a draft with its text and attachments", async () => {
  const { model } = await loadProjectModel();
  model.openEditor(FILE_TARGET);
  const firstDraft = model.drafts.value.get(CHANGED_PATH)!;
  firstDraft.text.value = "First";
  firstDraft.attachments.value = [LOG_ATTACHMENT];
  model.saveDraft(FILE_TARGET);

  model.editMessage(FILE_TARGET, 0);

  const editDraft = model.drafts.value.get(CHANGED_PATH)!;
  assert.equal(editDraft.text.value, "First");
  assert.deepEqual(editDraft.attachments.value, [LOG_ATTACHMENT]);
});

test("saving an edited message replaces its attachments", async () => {
  const { model } = await loadProjectModel();
  model.openEditor(FILE_TARGET);
  model.drafts.value.get(CHANGED_PATH)!.text.value = "First";
  model.drafts.value.get(CHANGED_PATH)!.attachments.value = [LOG_ATTACHMENT];
  model.saveDraft(FILE_TARGET);
  model.editMessage(FILE_TARGET, 0);

  model.drafts.value.get(CHANGED_PATH)!.attachments.value = [];
  model.saveDraft(FILE_TARGET);

  assert.deepEqual(model.review.comments.getMessages(FILE_TARGET)[0].attachments, []);
  assert.equal(model.review.comments.getMessages(FILE_TARGET).length, 1);
});

test("cancelling a draft throws its attachments away", async () => {
  const { model } = await loadProjectModel();
  model.openEditor(FILE_TARGET);
  model.drafts.value.get(CHANGED_PATH)!.attachments.value = [LOG_ATTACHMENT];

  model.closeEditor(FILE_TARGET);

  assert.equal(model.drafts.value.size, 0);
  assert.equal(model.review.comments.count, 0);
});

test("toggling the editor opens and closes it", async () => {
  const { model } = await loadProjectModel();

  model.toggleEditor(FILE_TARGET);
  assert.equal(model.drafts.value.size, 1);

  model.toggleEditor(FILE_TARGET);
  assert.equal(model.drafts.value.size, 0);
});

test("submitting the review sends the comments and attached file paths to Claude", async () => {
  const submitReview = mock.fn(async (_projectPath: string, _prompt: string): Promise<ReviewReply[]> => []);
  const { model } = await loadProjectModel({ submitReview });
  await addComment(model, FILE_TARGET, "Look at this", [LOG_ATTACHMENT]);

  await model.submitReview();

  const [projectPath, prompt] = submitReview.mock.calls[0].arguments;
  assert.equal(projectPath, PROJECT_PATH);
  assert.match(prompt, /Reviewer: Look at this\nAttached file log\.txt: \/attachments\/log\.txt/);
});

test("a new comment clears Claude's finished status", async () => {
  const { model } = await loadProjectModel({ submitReview: async () => [] });
  await addComment(model, FILE_TARGET, "Why?");
  await model.submitReview();

  await addComment(model, FILE_TARGET, "And this?");

  assert.equal(model.claudeStatus.value, undefined);
});

test("discarding the review clears Claude's finished status", async () => {
  const { model } = await loadProjectModel({ submitReview: async () => [] });
  await addComment(model, FILE_TARGET, "Why?");
  await model.submitReview();

  await model.discardReview();

  assert.equal(model.claudeStatus.value, undefined);
});

test("Claude's reply is added to the thread and the message is no longer pending", async () => {
  const { model } = await loadProjectModel({ submitReview: async () => [{ threadNumber: 1, text: "Because." }] });
  await addComment(model, FILE_TARGET, "Why?");

  await model.submitReview();

  const messages = model.review.comments.getMessages(FILE_TARGET);
  assert.deepEqual(
    messages.map((message) => [message.author, message.text, message.isPending]),
    [
      ["user", "Why?", false],
      ["claude", "Because.", false],
    ],
  );
  assert.deepEqual(model.claudeStatus.value, { kind: "done" });
});

test("a failed review shows the error and keeps the comment pending", async () => {
  const { model } = await loadProjectModel({
    submitReview: async () => {
      throw new Error("Claude is not logged in");
    },
  });
  await addComment(model, FILE_TARGET, "Why?");

  await model.submitReview();

  assert.deepEqual(model.claudeStatus.value, { kind: "failed", message: "Claude is not logged in" });
  assert.equal(model.review.comments.getMessages(FILE_TARGET)[0].isPending, true);
});

test("a review is not submitted while Claude is still answering", async () => {
  const submitReview = mock.fn(async (): Promise<ReviewReply[]> => []);
  const { model } = await loadProjectModel({ submitReview });
  await addComment(model, FILE_TARGET, "Why?");
  model.claudeStatus.value = { kind: "waiting" };

  await model.submitReview();

  assert.equal(submitReview.mock.callCount(), 0);
});

test("a review without comments is not submitted", async () => {
  const submitReview = mock.fn(async (): Promise<ReviewReply[]> => []);
  const { model } = await loadProjectModel({ submitReview });

  await model.submitReview();

  assert.equal(submitReview.mock.callCount(), 0);
  assert.equal(model.claudeStatus.value, undefined);
});

test("streamed Claude steps are collected in order", async () => {
  const { model } = await loadProjectModel();

  model.addClaudeStep({ kind: "text", text: "Reading" });
  model.addClaudeStep({ kind: "tool", text: "Read src/app.ts" });

  assert.deepEqual(
    model.claudeSteps.value.map((step) => step.text),
    ["Reading", "Read src/app.ts"],
  );
});

test("discarding the review removes every thread after the user confirms", async () => {
  const { model } = await loadProjectModel({ confirm: async () => true });
  await addComment(model, FILE_TARGET, "One");

  await model.discardReview();

  assert.equal(model.review.comments.count, 0);
});

test("discarding the review keeps everything when the user declines", async () => {
  const { model } = await loadProjectModel({ confirm: async () => false });
  await addComment(model, FILE_TARGET, "One");

  await model.discardReview();

  assert.equal(model.review.comments.count, 1);
});

test("rejecting a suggestion starts a draft that begins with the rejection", async () => {
  const { model } = await loadProjectModel();

  model.rejectSuggestion(FILE_TARGET);

  const draft = model.drafts.value.get(CHANGED_PATH)!;
  assert.equal(draft.text.value, "Rejected your suggestion: ");
  assert.equal(draft.isRejectingSuggestion, true);
});

test("the review pane follows the comments until the user chooses", async () => {
  const { model } = await loadProjectModel();
  assert.equal(model.isReviewPaneVisible, false);

  await addComment(model, FILE_TARGET, "One");
  assert.equal(model.isReviewPaneVisible, true);

  model.toggleReviewPane();
  assert.equal(model.isReviewPaneVisible, false);
});

test("opening a file tab loads the full diff and activates the tab", async () => {
  const { model } = await loadProjectModel();

  await model.openFileTab(CHANGED_PATH);

  assert.deepEqual(model.openFilePaths.value, [CHANGED_PATH]);
  assert.equal(model.activeTabId.value, CHANGED_PATH);
  assert.equal(model.findAllLines(CHANGED_PATH).length, 5);
});

test("a file tab that fails to load is not opened and the user sees why", async () => {
  const alert = mock.fn((_message: string) => {});
  window.alert = alert;
  const { model } = await loadProjectModel();
  model.findFileHistory(CHANGED_PATH).loadCommits = async () => {
    throw new Error("git failed");
  };

  await model.openFileTab(CHANGED_PATH);

  assert.deepEqual(alert.mock.calls[0].arguments, ["git failed"]);
  assert.deepEqual(model.openFilePaths.value, []);
});

test("showing a file in the overview leaves the file tab closed and asks to scroll to it", async () => {
  const { model } = await loadProjectModel();
  await model.openFileTab(CHANGED_PATH);

  model.showFileInOverview(CHANGED_PATH);

  assert.equal(model.activeTabId.value, OVERVIEW_TAB_ID);
  assert.deepEqual(model.revealRequest.value, { kind: "file", path: CHANGED_PATH });
});

test("closing a tab returns to the overview", async () => {
  const { model } = await loadProjectModel();
  await model.openFileTab(CHANGED_PATH);

  model.closeTab(CHANGED_PATH);

  assert.deepEqual(model.openFilePaths.value, []);
  assert.equal(model.activeTabId.value, OVERVIEW_TAB_ID);
});

test("showing a comment expands its section and thread and asks the view to scroll to it", async () => {
  const { model } = await loadProjectModel();
  model.setSectionCollapsed(CHANGED_PATH, true);
  model.toggleThreadCollapsed(FILE_TARGET);

  model.showComment(FILE_TARGET);

  assert.equal(model.collapsedPaths.value.has(CHANGED_PATH), false);
  assert.equal(model.collapsedThreadKeys.value.has(CHANGED_PATH), false);
  assert.deepEqual(model.revealRequest.value, { kind: "thread", target: FILE_TARGET });
});

test("without the context setting only changed lines and commented context are shown", async () => {
  const { model } = await loadProjectModel();
  model.settings.value = { ...model.settings.value, showContextLines: false };

  const shownKinds = model.findShownLines(model.fileChanges.value[0]).map((line) => line.kind);

  assert.deepEqual(shownKinds, ["hunk", "removed", "added"]);
});

test("with the context setting context lines are shown too", async () => {
  const { model } = await loadProjectModel();
  model.settings.value = { ...model.settings.value, showContextLines: true };

  const shownKinds = model.findShownLines(model.fileChanges.value[0]).map((line) => line.kind);

  assert.deepEqual(shownKinds, ["hunk", "context", "removed", "added"]);
});

const TEST_FILE_CHANGES = {
  listChangedFiles: async () => [CHANGED_FILE, { path: "src/app.test.ts", status: "M" }],
  getChangedFileTree: async () => [
    { kind: "file" as const, name: "app.ts", changedFile: CHANGED_FILE },
    { kind: "file" as const, name: "app.test.ts", changedFile: { path: "src/app.test.ts", status: "M" } },
  ],
};

test("files matching the hidden patterns are left out until they are shown", async () => {
  const { model } = await loadProjectModel(TEST_FILE_CHANGES);

  assert.deepEqual(model.shownFileChanges.value.map((fileChange) => fileChange.changedFile.path), [CHANGED_PATH]);
  assert.equal(model.hiddenFileCount.value, 1);

  model.areHiddenFilesShown.value = true;

  assert.equal(model.shownFileChanges.value.length, 2);
  assert.equal(model.hiddenFileCount.value, 1);
});

test("hidden files are left out of the file tree and of moving to the next file", async () => {
  const { model } = await loadProjectModel(TEST_FILE_CHANGES);
  model.selectFile(CHANGED_PATH);

  model.selectAdjacentFile(1);

  assert.deepEqual(model.shownFileTree.value.map((node) => node.kind === "file" && node.name), ["app.ts"]);
  assert.equal(model.selectedPath.value, CHANGED_PATH);
});

test("changing the hidden patterns in the settings changes what is shown", async () => {
  const { model } = await loadProjectModel(TEST_FILE_CHANGES);

  model.settings.value = { ...model.settings.value, hiddenFilePatterns: ["app.ts"] };

  assert.deepEqual(model.shownFileChanges.value.map((fileChange) => fileChange.changedFile.path), ["src/app.test.ts"]);
});

test("selecting the next file moves through the changed files", async () => {
  const { model } = await loadProjectModel({
    getChangedFileTree: async () => [
      { kind: "file", name: "a.ts", changedFile: { path: "a.ts", status: "M" } },
      { kind: "file", name: "b.ts", changedFile: { path: "b.ts", status: "M" } },
    ],
  });

  model.selectAdjacentFile(1);
  assert.equal(model.selectedPath.value, "a.ts");

  model.selectAdjacentFile(1);
  assert.equal(model.selectedPath.value, "b.ts");

  model.selectAdjacentFile(1);
  assert.equal(model.selectedPath.value, "b.ts");
});

test("zooming changes the saved ui scale by one step and clamps it", async () => {
  const saveSettings = mock.fn(async (_settings: unknown) => {});
  const { model } = await loadProjectModel({ saveSettings });

  await model.changeUiScale(10);
  await model.changeUiScale(100000);

  const [first, second] = saveSettings.mock.calls.map((call) => (call.arguments[0] as { uiScalePercent: number }).uiScalePercent);
  assert.equal(first, model.settings.value.uiScalePercent + 10);
  assert.ok(second < 100000);
});

test("a project change refreshes the files and marks changed files' comments outdated", async () => {
  let diffText = "const count = 2;";
  const { model } = await loadProjectModel({
    getFileDiff: async () => [{ kind: "added", text: diffText, newLineNumber: 2 }],
  });
  await addComment(model, FILE_TARGET, "Why?");

  diffText = "const count = 3;";
  model.requestRefresh();
  await settle();

  assert.equal(model.review.comments.isOutdated(FILE_TARGET), true);
});

test("a project change that removes a file drops its comments", async () => {
  let changedFiles = [{ path: CHANGED_PATH, status: "M" }];
  const { model } = await loadProjectModel({ listChangedFiles: async () => changedFiles });
  await addComment(model, FILE_TARGET, "Why?");

  changedFiles = [];
  model.requestRefresh();
  await settle();

  assert.equal(model.review.comments.count, 0);
  assert.deepEqual(model.fileChanges.value, []);
});

test("a file title opens the file tab", async () => {
  const { model } = await loadProjectModel();

  model.openFileFromTitle(CHANGED_PATH);
  await settle();

  assert.equal(model.activeTabId.value, CHANGED_PATH);
});

test("with an editor a file title opens the file view of the editor", async () => {
  const { model } = await loadProjectModel();
  const openedPaths: string[] = [];
  model.openFileView = (path) => openedPaths.push(path);

  model.openFileFromTitle(CHANGED_PATH);

  assert.deepEqual(openedPaths, [CHANGED_PATH]);
  assert.equal(model.activeTabId.value, OVERVIEW_TAB_ID);
});

test("a general comment stays when the changed files are refreshed, a comment on a vanished file does not", async () => {
  let changedFiles = [CHANGED_FILE, { path: "src/gone.ts", status: "M" as const }];
  const { model } = await loadProjectModel({ listChangedFiles: async () => changedFiles });
  await addComment(model, GENERAL_COMMENT_TARGET, "Overall");
  await addComment(model, { path: "src/gone.ts" }, "Remove?");

  changedFiles = [CHANGED_FILE];
  await model.loadChanges();

  assert.deepEqual(model.review.comments.all.map((thread) => thread.target), [GENERAL_COMMENT_TARGET]);
});
