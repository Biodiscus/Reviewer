import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import type { Attachment } from "../../../src/common/reviewerApi";
import { MarkdownEditor } from "../../../src/renderer/markdown/markdownEditor.js";
import { h, signal, type Signal } from "../../../src/renderer/vendor/preact.js";
import { mount, pasteInto, settle } from "../support/dom.js";

const PASTED_IMAGE_PATH = "/attachments/pasted-1.png";

interface EditorSetup {
  textarea: HTMLTextAreaElement;
  container: HTMLElement;
  text: Signal<string>;
  attachments: Signal<Attachment[]>;
  savePastedImage: ReturnType<typeof mock.fn<(image: File) => Promise<string>>>;
  chooseAttachments: ReturnType<typeof mock.fn<() => Promise<Attachment[]>>>;
}

function mountEditor(options: { text?: string; commentedCode?: string[] } = {}): EditorSetup {
  const text = signal(options.text ?? "");
  const attachments = signal<Attachment[]>([]);
  const savePastedImage = mock.fn(async (_image: File) => PASTED_IMAGE_PATH);
  const chooseAttachments = mock.fn(async (): Promise<Attachment[]> => []);
  const container = mount(
    <MarkdownEditor
      text={text}
      attachments={attachments}
      commentedCode={options.commentedCode ?? []}
      commentedLanguage={undefined}
      savePastedImage={savePastedImage}
      chooseAttachments={chooseAttachments}
    />,
  );
  const textarea = container.querySelector("textarea")!;
  return { container, textarea, text, attachments, savePastedImage, chooseAttachments };
}

function clickButton(container: HTMLElement, label: string): void {
  container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click();
}

beforeEach(() => {
  document.body.replaceChildren();
});

test("a pasted image is saved and linked in the comment", async () => {
  const { textarea, text, savePastedImage } = mountEditor();
  const image = new File([new Uint8Array([1, 2, 3])], "screenshot.png", { type: "image/png" });

  const pasteEvent = pasteInto(textarea, { image });
  await settle();

  assert.equal(pasteEvent.defaultPrevented, true);
  assert.deepEqual(savePastedImage.mock.calls[0].arguments, [image]);
  assert.equal(text.value, `![pasted image](${PASTED_IMAGE_PATH})\n`);
  assert.equal(textarea.value, text.value);
});

test("a pasted image is linked on its own line below the typed text", async () => {
  const { textarea, text } = mountEditor({ text: "See this:" });
  textarea.setSelectionRange(9, 9);

  pasteInto(textarea, { image: new File([new Uint8Array([1])], "a.png", { type: "image/png" }) });
  await settle();

  assert.equal(text.value, `See this:\n![pasted image](${PASTED_IMAGE_PATH})\n`);
});

test("the image wins when the clipboard holds both an image and text", async () => {
  const { textarea, text, savePastedImage } = mountEditor();

  pasteInto(textarea, {
    text: "file name",
    image: new File([new Uint8Array([1])], "a.png", { type: "image/png" }),
  });
  await settle();

  assert.equal(savePastedImage.mock.callCount(), 1);
  assert.equal(text.value, `![pasted image](${PASTED_IMAGE_PATH})\n`);
});

test("a pasted file that is not an image is not saved", async () => {
  const { textarea, savePastedImage } = mountEditor();

  pasteInto(textarea, { image: new File(["text"], "notes.txt", { type: "text/plain" }) });
  await settle();

  assert.equal(savePastedImage.mock.callCount(), 0);
});

test("the user sees the reason when a pasted image is rejected", async () => {
  const alert = mock.fn((_message: string) => {});
  window.alert = alert;
  const { textarea, text, savePastedImage } = mountEditor({ text: "keep me" });
  savePastedImage.mock.mockImplementation(async () => {
    throw new Error("Rejected pasted image of type: image/svg+xml");
  });

  pasteInto(textarea, { image: new File([new Uint8Array([1])], "a.svg", { type: "image/png" }) });
  await settle();

  assert.deepEqual(alert.mock.calls[0].arguments, ["Rejected pasted image of type: image/svg+xml"]);
  assert.equal(text.value, "keep me");
});

test("pasted text becomes a code block", () => {
  const { textarea, text } = mountEditor();

  const pasteEvent = pasteInto(textarea, { text: "const answer = 42;\n" });

  assert.equal(pasteEvent.defaultPrevented, true);
  assert.equal(text.value, "```\nconst answer = 42;\n```\n");
});

test("an empty paste is left to the browser", () => {
  const { textarea, text } = mountEditor();

  const pasteEvent = pasteInto(textarea, {});

  assert.equal(pasteEvent.defaultPrevented, false);
  assert.equal(text.value, "");
});

test("choosing files adds them to the attachments", async () => {
  const { container, attachments, chooseAttachments } = mountEditor();
  chooseAttachments.mock.mockImplementation(async () => [{ name: "log.txt", path: "/attachments/log.txt" }]);

  clickButton(container, "Attach files");
  await settle();

  assert.deepEqual(attachments.value, [{ name: "log.txt", path: "/attachments/log.txt" }]);
  assert.equal(container.querySelector(".attachment-name")!.textContent, "log.txt");
});

test("choosing files twice keeps the earlier attachments", async () => {
  const { container, attachments, chooseAttachments } = mountEditor();
  chooseAttachments.mock.mockImplementationOnce(async () => [{ name: "a.txt", path: "/a.txt" }], 0);
  chooseAttachments.mock.mockImplementationOnce(async () => [{ name: "b.txt", path: "/b.txt" }], 1);

  clickButton(container, "Attach files");
  await settle();
  clickButton(container, "Attach files");
  await settle();

  assert.deepEqual(
    attachments.value.map((attachment) => attachment.name),
    ["a.txt", "b.txt"],
  );
});

test("cancelling the file dialog changes nothing", async () => {
  const { container, attachments } = mountEditor();

  clickButton(container, "Attach files");
  await settle();

  assert.deepEqual(attachments.value, []);
  assert.equal(container.querySelector(".attachment-list"), null);
});

test("removing an attachment keeps the others", async () => {
  const { container, attachments } = mountEditor();
  attachments.value = [
    { name: "a.txt", path: "/a.txt" },
    { name: "b.txt", path: "/b.txt" },
  ];
  await settle();

  clickButton(container, "Remove a.txt");
  await settle();

  assert.deepEqual(attachments.value, [{ name: "b.txt", path: "/b.txt" }]);
});

test("typing updates the comment text", () => {
  const { textarea, text } = mountEditor();

  textarea.value = "looks good";
  textarea.dispatchEvent(new Event("input", { bubbles: true }));

  assert.equal(text.value, "looks good");
});

test("adding a suggestion copies the commented code into a suggestion block", () => {
  const { container, text } = mountEditor({ commentedCode: ["let x = 1;"] });

  clickButton(container, "Add a suggestion");

  assert.equal(text.value, "```suggestion\nlet x = 1;\n```\n");
});

test("the review tab shows the rendered comment and the write tab brings back the editor", async () => {
  const { container, textarea } = mountEditor({ text: "**bold**" });
  const [writeTab, reviewTab] = container.querySelectorAll<HTMLButtonElement>("[role=tab]");

  reviewTab.click();
  await settle();

  assert.equal(textarea.hidden, true);
  assert.equal(container.querySelector(".markdown-preview strong")!.textContent, "bold");

  writeTab.click();
  await settle();

  assert.equal(textarea.hidden, false);
});

test("the review tab says when there is nothing to preview", async () => {
  const { container } = mountEditor();

  container.querySelectorAll<HTMLButtonElement>("[role=tab]")[1].click();
  await settle();

  assert.equal(container.querySelector(".markdown-preview")!.textContent.trim(), "Nothing to preview");
});
