import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { createVscodeReviewerApi } from "../../../src/renderer/vscode/vscodeReviewerApi.js";
import { settle } from "../support/dom.js";

const postMessage = mock.fn();

let messageSource: EventTarget;

function receiveMessage(message: unknown): void {
  messageSource.dispatchEvent(new MessageEvent("message", { data: message }));
}

beforeEach(() => {
  postMessage.mock.resetCalls();
  messageSource = new EventTarget();
});

test("a call is sent to the extension and resolves with its reply", async () => {
  const reviewerApi = createVscodeReviewerApi({ postMessage }, messageSource);

  const changedFiles = reviewerApi.listChangedFiles("/project");
  const [request] = postMessage.mock.calls[0].arguments;
  receiveMessage({ requestId: request.requestId, result: [{ path: "a.ts", status: "M" }] });

  assert.deepEqual(request, { requestId: request.requestId, channel: "git:list-changed-files", args: ["/project"] });
  assert.deepEqual(await changedFiles, [{ path: "a.ts", status: "M" }]);
});

test("a call is rejected with the error message of the extension", async () => {
  const reviewerApi = createVscodeReviewerApi({ postMessage }, messageSource);

  const settings = reviewerApi.getSettings();
  const [request] = postMessage.mock.calls[0].arguments;
  receiveMessage({ requestId: request.requestId, errorMessage: "disk is full" });

  await assert.rejects(settings, { message: "disk is full" });
});

test("an event from the extension calls the registered callback", async () => {
  const reviewerApi = createVscodeReviewerApi({ postMessage }, messageSource);
  const onProjectChanged = mock.fn();
  reviewerApi.onProjectChanged(onProjectChanged);

  receiveMessage({ event: "project:changed" });
  await settle();

  assert.equal(onProjectChanged.mock.callCount(), 1);
});

test("a Claude step is handed to the callback", () => {
  const reviewerApi = createVscodeReviewerApi({ postMessage }, messageSource);
  const onClaudeStep = mock.fn();
  reviewerApi.onClaudeStep(onClaudeStep);

  receiveMessage({ event: "claude:step", payload: { kind: "text", text: "Reading" } });

  assert.deepEqual(onClaudeStep.mock.calls[0].arguments, [{ kind: "text", text: "Reading" }]);
});

test("a file opened in the editor is handed to the callback", async () => {
  const reviewerApi = createVscodeReviewerApi({ postMessage }, messageSource);
  const onFileOpened = mock.fn();
  reviewerApi.onFileOpened(onFileOpened);

  receiveMessage({ event: "editor:file-opened", payload: "src/app.ts" });
  await settle();

  assert.deepEqual(onFileOpened.mock.calls[0].arguments, ["src/app.ts"]);
});

test("a file is opened in the editor through the extension", async () => {
  const reviewerApi = createVscodeReviewerApi({ postMessage }, messageSource);

  void reviewerApi.openFileInEditor("src/app.ts");

  const [request] = postMessage.mock.calls[0].arguments;
  assert.deepEqual(request, { requestId: request.requestId, channel: "editor:open-file", args: ["src/app.ts"] });
});

test("the file asked for before the page loaded is taken from the extension", async () => {
  const reviewerApi = createVscodeReviewerApi({ postMessage }, messageSource);

  const pendingFile = reviewerApi.takePendingFile();
  const [request] = postMessage.mock.calls[0].arguments;
  receiveMessage({ requestId: request.requestId, result: "src/app.ts" });

  assert.equal(request.channel, "editor:take-pending-file");
  assert.equal(await pendingFile, "src/app.ts");
});
