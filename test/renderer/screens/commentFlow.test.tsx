import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { Attachment } from "../../../src/common/reviewerApi";
import { FileSection } from "../../../src/renderer/screens/fileSection.js";
import type { ProjectModel } from "../../../src/renderer/screens/projectModel.js";
import { h } from "../../../src/renderer/vendor/preact.js";
import { mount, pasteInto, settle } from "../support/dom.js";
import { CHANGED_PATH, loadProjectModel } from "../support/project.js";

const LOG_ATTACHMENT: Attachment = { name: "log.txt", path: "/attachments/log.txt" };

interface Section {
  container: HTMLElement;
  model: ProjectModel;
}

async function mountSection(chosenAttachments: Attachment[] = [LOG_ATTACHMENT]): Promise<Section> {
  const { model } = await loadProjectModel({ chooseAttachments: async () => chosenAttachments });
  const container = mount(<FileSection model={model} fileChange={model.fileChanges.value[0]} />);
  return { container, model };
}

async function click(container: HTMLElement, label: string): Promise<void> {
  container.querySelector<HTMLElement>(`[aria-label="${label}"]`)!.click();
  await settle();
}

async function writeComment(container: HTMLElement, text: string): Promise<void> {
  const textarea = container.querySelector("textarea")!;
  textarea.value = text;
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
}

beforeEach(() => {
  document.body.replaceChildren();
});

test("the section lists the file path and its change counts", async () => {
  const { container } = await mountSection();

  assert.equal(container.querySelector(".file-path")!.textContent, CHANGED_PATH);
  assert.equal(container.querySelector(".added-count")!.textContent, "+1");
  assert.equal(container.querySelector(".removed-count")!.textContent, "−1");
});

test("a file comment starts as an editor with the attach button", async () => {
  const { container } = await mountSection();

  await click(container, `Review on ${CHANGED_PATH}`);

  assert.ok(container.querySelector(".comment-form textarea"));
  assert.ok(container.querySelector('[aria-label="Attach files"]'));
});

test("a comment with a pasted image and an attached file is saved and shown with both", async () => {
  const { container, model } = await mountSection();
  await click(container, `Review on ${CHANGED_PATH}`);

  pasteInto(container.querySelector("textarea")!, {
    image: new File([new Uint8Array([1, 2, 3])], "screenshot.png", { type: "image/png" }),
  });
  await settle();
  await click(container, "Attach files");
  await click(container, "Save this comment");

  assert.equal(container.querySelector(".comment-form"), null);
  const message = container.querySelector(".review-comment")!;
  assert.equal(message.querySelector("img")!.getAttribute("src"), "/attachments/pasted-1.png");
  assert.equal(message.querySelector(".attachment-name")!.textContent, "log.txt");
  assert.equal(message.querySelector(".attachment [aria-label^='Remove']"), null);
  assert.equal(message.querySelector(".pending-badge")!.textContent, "Pending");
  assert.equal(model.review.comments.count, 1);
});

test("the typed text and the attachments both reach the saved message", async () => {
  const { container, model } = await mountSection();
  await click(container, `Review on ${CHANGED_PATH}`);

  await writeComment(container, "This crashes, see the log");
  await click(container, "Attach files");
  await click(container, "Save this comment");

  const [message] = model.review.comments.getMessages({ path: CHANGED_PATH });
  assert.equal(message.text, "This crashes, see the log");
  assert.deepEqual(message.attachments, [LOG_ATTACHMENT]);
});

test("an attachment can be removed before the comment is saved", async () => {
  const { container, model } = await mountSection();
  await click(container, `Review on ${CHANGED_PATH}`);
  await writeComment(container, "Look");
  await click(container, "Attach files");

  await click(container, "Remove log.txt");
  await click(container, "Save this comment");

  assert.deepEqual(model.review.comments.getMessages({ path: CHANGED_PATH })[0].attachments, []);
  assert.equal(container.querySelector(".attachment-list"), null);
});

test("cancelling a comment discards it and its attachments", async () => {
  const { container, model } = await mountSection();
  await click(container, `Review on ${CHANGED_PATH}`);
  await writeComment(container, "Look");
  await click(container, "Attach files");

  await click(container, "Cancel this comment");

  assert.equal(container.querySelector(".comment-panel"), null);
  assert.equal(model.review.comments.count, 0);
});

test("editing a saved comment brings back its text and attachments", async () => {
  const { container } = await mountSection();
  await click(container, `Review on ${CHANGED_PATH}`);
  await writeComment(container, "Look");
  await click(container, "Attach files");
  await click(container, "Save this comment");

  container.querySelector<HTMLElement>(".message-menu-items button")!.click();
  await settle();

  assert.equal(container.querySelector("textarea")!.value, "Look");
  assert.equal(container.querySelector(".comment-form .attachment-name")!.textContent, "log.txt");
});

test("removing a saved comment removes the whole thread", async () => {
  const { container, model } = await mountSection();
  await click(container, `Review on ${CHANGED_PATH}`);
  await writeComment(container, "Look");
  await click(container, "Save this comment");

  const [, removeButton] = container.querySelectorAll<HTMLElement>(".message-menu-items button");
  removeButton.click();
  await settle();

  assert.equal(model.review.comments.count, 0);
  assert.equal(container.querySelector(".comment-panel"), null);
});

test("a thread can be collapsed and expanded again", async () => {
  const { container } = await mountSection();
  await click(container, `Review on ${CHANGED_PATH}`);
  await writeComment(container, "Look");
  await click(container, "Save this comment");

  await click(container, "Collapse or expand this thread");
  assert.ok(container.querySelector(".comment-panel.collapsed"));

  await click(container, "Collapse or expand this thread");
  assert.equal(container.querySelector(".comment-panel.collapsed"), null);
});

test("replying to a thread opens a new editor under the messages", async () => {
  const { container } = await mountSection();
  await click(container, `Review on ${CHANGED_PATH}`);
  await writeComment(container, "Look");
  await click(container, "Save this comment");

  await click(container, "Write a reply");

  assert.ok(container.querySelector(".comment-form textarea"));
  assert.equal(container.querySelector('[aria-label="Write a reply"]'), null);
});

test("the comment button on a changed line opens an editor under that line", async () => {
  const { container, model } = await mountSection();

  await click(container, "Comment on this line");

  assert.equal(model.drafts.value.size, 1);
  assert.ok(container.querySelector(".diff .comment-form textarea"));
});

test("a suggestion on an added line is shown as a diff against the commented code", async () => {
  const { container } = await mountSection();
  const addedLineButton = container.querySelectorAll<HTMLElement>('[aria-label="Comment on this line"]')[1];
  addedLineButton.click();
  await settle();

  await click(container, "Add a suggestion");
  await click(container, "Save this comment");

  const suggestionLines = [...container.querySelectorAll(".suggestion-diff .suggestion-line")];
  assert.ok(suggestionLines.length > 0);
});

test("ticking viewed collapses the file section", async () => {
  const { container, model } = await mountSection();

  const viewedCheckbox = container.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
  viewedCheckbox.click();
  await settle();

  assert.equal(model.collapsedPaths.value.has(CHANGED_PATH), true);
  assert.ok(container.querySelector("article.collapsed"));
});

test("clicking the file path opens the file in its own tab", async () => {
  const { container, model } = await mountSection();

  container.querySelector<HTMLElement>(".file-path")!.click();
  await settle();

  assert.equal(model.activeTabId.value, CHANGED_PATH);
});
