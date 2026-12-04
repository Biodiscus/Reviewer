import assert from "node:assert/strict";
import { test } from "node:test";
import { MarkdownView } from "../../../src/renderer/markdown/markdownView.js";
import { h, render } from "../../../src/renderer/vendor/preact.js";
import { mount, settle } from "../support/dom.js";

function mountView(markdown: string, commentedCode: string[] = [], commentedLanguage?: string): HTMLElement {
  return mount(<MarkdownView markdown={markdown} commentedCode={commentedCode} commentedLanguage={commentedLanguage} />);
}

test("markdown is rendered as html", () => {
  const container = mountView("Some **bold** text and `code`");

  assert.equal(container.querySelector("strong")!.textContent, "bold");
  assert.equal(container.querySelector("code")!.textContent, "code");
});

test("single line breaks are kept", () => {
  const container = mountView("one\ntwo");

  assert.ok(container.querySelector("br"));
});

test("an image link becomes an image", () => {
  const container = mountView("![pasted image](/attachments/pasted-1.png)");

  assert.equal(container.querySelector("img")!.getAttribute("src"), "/attachments/pasted-1.png");
});

test("raw html typed in a comment is shown as text instead of being rendered", () => {
  const container = mountView("<script>alert(1)</script>");

  assert.equal(container.querySelector("script"), null);
  assert.match(container.textContent, /<script>/);
});

test("clicking a link in a comment does not navigate", () => {
  const container = mountView("[docs](https://example.com)");
  const clickEvent = new MouseEvent("click", { bubbles: true, cancelable: true });

  container.querySelector("a")!.dispatchEvent(clickEvent);

  assert.equal(clickEvent.defaultPrevented, true);
});

test("a suggestion is shown as removed and added lines", () => {
  const container = mountView("```suggestion\nlet x = 2;\n```", ["let x = 1;"]);

  const rows = [...container.querySelectorAll(".suggestion-diff .suggestion-line")];
  assert.deepEqual(
    rows.map((row) => [row.className, row.textContent]),
    [
      ["suggestion-line suggestion-removed", "-let x = 1;"],
      ["suggestion-line suggestion-added", "+let x = 2;"],
    ],
  );
  assert.equal(container.querySelector("code.language-suggestion"), null);
});

test("a file edit is shown as its path with removed and added lines", async () => {
  const container = mountView("```edit notes.unknown\n<<<<<<< old\nold\n=======\nnew one\nnew two\n>>>>>>> new\n```");
  await settle();

  const rows = [...container.querySelectorAll(".suggestion-diff > span")];
  assert.deepEqual(
    rows.map((row) => [row.className, row.textContent]),
    [
      ["file-edit-path", "notes.unknown"],
      ["suggestion-line suggestion-removed", "-old"],
      ["suggestion-line suggestion-added", "+new one"],
      ["suggestion-line suggestion-added", "+new two"],
    ],
  );
  assert.equal(container.querySelector("code.language-edit"), null);
});

test("a file edit that appends shows only added lines", async () => {
  const container = mountView("```edit CLAUDE.md\n<<<<<<< old\n=======\nnew rule\n>>>>>>> new\n```");
  await settle();

  assert.equal(container.querySelectorAll(".suggestion-removed").length, 0);
  assert.equal(container.querySelector(".suggestion-added")!.textContent, "+new rule");
});

test("an edit block that is not complete stays plain code", async () => {
  const container = mountView("```edit notes.unknown\n<<<<<<< old\nold\n```");
  await settle();

  assert.equal(container.querySelector(".suggestion-diff"), null);
  assert.ok(container.querySelector("code.language-edit"));
});

test("a code block in a known language is highlighted", async () => {
  const container = mountView("```ts\nconst x = 1;\n```");
  await settle();
  await settle();

  assert.ok(container.querySelectorAll("code .token").length > 0);
});

test("a code block in an unknown language stays plain", async () => {
  const container = mountView("```notalanguage\nplain text\n```");
  await settle();

  assert.equal(container.querySelector("code .token"), null);
  assert.equal(container.querySelector("code")!.textContent.trim(), "plain text");
});

test("changing the markdown renders the new text", () => {
  const container = document.createElement("div");
  document.body.append(container);
  render(<MarkdownView markdown="first" commentedCode={[]} commentedLanguage={undefined} />, container);

  render(<MarkdownView markdown="second" commentedCode={[]} commentedLanguage={undefined} />, container);

  assert.equal(container.textContent.trim(), "second");
});
