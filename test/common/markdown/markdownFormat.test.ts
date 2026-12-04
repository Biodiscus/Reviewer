import assert from "node:assert/strict";
import { test } from "node:test";
import { addSuggestion, pasteAsContext, pasteImageLink } from "../../../src/common/markdown/markdownFormat";

test("suggestion on an empty comment gives an empty suggestion block with the cursor inside", () => {
  const result = addSuggestion({ text: "", selectionStart: 0, selectionEnd: 0 }, []);

  assert.equal(result.text, "```suggestion\n\n```");
  assert.equal(result.selectionStart, "```suggestion\n".length);
  assert.equal(result.selectionEnd, "```suggestion\n".length);
});

test("suggestion wraps the whole line the selection is on", () => {
  const result = addSuggestion({ text: "intro\nconst a = 1;", selectionStart: 8, selectionEnd: 10 }, []);

  assert.equal(result.text, "intro\n```suggestion\nconst a = 1;\n```");
});

test("suggestion with commented code is prefilled with that code and selects it", () => {
  const result = addSuggestion({ text: "", selectionStart: 0, selectionEnd: 0 }, ["const a = 1;", "const b = 2;"]);

  assert.equal(result.text, "```suggestion\nconst a = 1;\nconst b = 2;\n```\n");
  assert.equal(result.text.slice(result.selectionStart, result.selectionEnd), "const a = 1;\nconst b = 2;");
});

test("suggestion with commented code goes above the line the cursor is on", () => {
  const result = addSuggestion({ text: "Please fix", selectionStart: 4, selectionEnd: 4 }, ["x"]);

  assert.equal(result.text, "```suggestion\nx\n```\nPlease fix");
});

test("pasting at the start of an empty comment becomes a code block with the cursor after it", () => {
  const result = pasteAsContext({ text: "", selectionStart: 0, selectionEnd: 0 }, "const a = 1;\n");

  assert.equal(result.text, "```\nconst a = 1;\n```\n");
  assert.equal(result.selectionStart, result.text.length);
});

test("pasting in the middle of a line starts the code block on a new line", () => {
  const result = pasteAsContext({ text: "See this", selectionStart: 8, selectionEnd: 8 }, "x");

  assert.equal(result.text, "See this\n```\nx\n```\n");
});

test("pasting over a selection replaces it", () => {
  const result = pasteAsContext({ text: "a\nold\nb", selectionStart: 2, selectionEnd: 5 }, "new");

  assert.equal(result.text, "a\n```\nnew\n```\n\nb");
});

test("pasting an image adds a link to its file on its own line", () => {
  const result = pasteImageLink({ text: "Look", selectionStart: 4, selectionEnd: 4 }, "/tmp/a.png");

  assert.equal(result.text, "Look\n![pasted image](/tmp/a.png)\n");
  assert.equal(result.selectionStart, result.text.length);
});
