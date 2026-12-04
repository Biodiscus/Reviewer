import assert from "node:assert/strict";
import { test } from "node:test";
import { applyFormat } from "../../../src/common/markdown/markdownFormat";

test("bold wraps the selected text and keeps it selected", () => {
  const result = applyFormat({ text: "fix this now", selectionStart: 4, selectionEnd: 8 }, "bold", []);

  assert.equal(result.text, "fix **this** now");
  assert.equal(result.text.slice(result.selectionStart, result.selectionEnd), "this");
});

test("italic without a selection puts the cursor between the markers", () => {
  const result = applyFormat({ text: "ab", selectionStart: 1, selectionEnd: 1 }, "italic", []);

  assert.equal(result.text, "a__b");
  assert.equal(result.selectionStart, 2);
  assert.equal(result.selectionEnd, 2);
});

test("heading prefixes the line the cursor is on", () => {
  const result = applyFormat({ text: "first\nsecond", selectionStart: 8, selectionEnd: 8 }, "heading", []);

  assert.equal(result.text, "first\n### second");
});

test("quote prefixes every selected line", () => {
  const result = applyFormat({ text: "one\ntwo\nthree", selectionStart: 2, selectionEnd: 6 }, "quote", []);

  assert.equal(result.text, "> one\n> two\nthree");
});

test("a format on the first line works when the text starts with a line break", () => {
  const result = applyFormat({ text: "\nsecond", selectionStart: 0, selectionEnd: 0 }, "bulletList", []);

  assert.equal(result.text, "- \nsecond");
});

test("suggestion on an empty comment gives an empty suggestion block with the cursor inside", () => {
  const result = applyFormat({ text: "", selectionStart: 0, selectionEnd: 0 }, "suggestion", []);

  assert.equal(result.text, "```suggestion\n\n```");
  assert.equal(result.selectionStart, "```suggestion\n".length);
  assert.equal(result.selectionEnd, "```suggestion\n".length);
});

test("suggestion wraps the whole line the selection is on", () => {
  const result = applyFormat({ text: "intro\nconst a = 1;", selectionStart: 8, selectionEnd: 10 }, "suggestion", []);

  assert.equal(result.text, "intro\n```suggestion\nconst a = 1;\n```");
});

test("link wraps the selection as link text", () => {
  const result = applyFormat({ text: "docs", selectionStart: 0, selectionEnd: 4 }, "link", []);

  assert.equal(result.text, "[docs](url)");
});

test("suggestion with commented code is prefilled with that code and selects it", () => {
  const result = applyFormat({ text: "", selectionStart: 0, selectionEnd: 0 }, "suggestion", ["const a = 1;", "const b = 2;"]);

  assert.equal(result.text, "```suggestion\nconst a = 1;\nconst b = 2;\n```\n");
  assert.equal(result.text.slice(result.selectionStart, result.selectionEnd), "const a = 1;\nconst b = 2;");
});

test("suggestion with commented code goes above the line the cursor is on", () => {
  const result = applyFormat({ text: "Please fix", selectionStart: 4, selectionEnd: 4 }, "suggestion", ["x"]);

  assert.equal(result.text, "```suggestion\nx\n```\nPlease fix");
});
