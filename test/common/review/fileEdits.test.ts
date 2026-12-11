import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyFileEditToText,
  findDeletedPaths,
  findFileEdits,
  validateDeletedPaths,
  validateFileEdits,
} from "../../../src/common/review/fileEdits";

const EDIT_REPLY = [
  "Added a logger.",
  "```edit package.json",
  "<<<<<<< old",
  '  "name": "reviewer",',
  "=======",
  '  "name": "reviewer",',
  '  "dependencies": { "pino": "9.0.0" },',
  ">>>>>>> new",
  "```",
  "```edit CLAUDE.md",
  "<<<<<<< old",
  "=======",
  "Log through the logger.",
  ">>>>>>> new",
  "```",
].join("\n");

test("finds every edit block of a reply with its path, old text and new text", () => {
  const edits = findFileEdits(EDIT_REPLY);

  assert.deepEqual(edits, [
    {
      path: "package.json",
      oldText: '  "name": "reviewer",',
      newText: '  "name": "reviewer",\n  "dependencies": { "pino": "9.0.0" },',
    },
    { path: "CLAUDE.md", oldText: "", newText: "Log through the logger." },
  ]);
});

test("a reply without edit blocks has no edits", () => {
  assert.deepEqual(findFileEdits("```suggestion\nnew\n```"), []);
});

test("replaces the old text with the new text", () => {
  const edit = { path: "a.ts", oldText: "let x = 1;", newText: "let x = 2;" };

  assert.equal(applyFileEditToText("a\nlet x = 1;\nb", edit), "a\nlet x = 2;\nb");
});

test("an empty old text appends the new text on its own line", () => {
  const edit = { path: "CLAUDE.md", oldText: "", newText: "new rule" };

  assert.equal(applyFileEditToText("old rule", edit), "old rule\nnew rule\n");
  assert.equal(applyFileEditToText("old rule\n", edit), "old rule\nnew rule\n");
  assert.equal(applyFileEditToText("", edit), "new rule\n");
});

test("does not interpret replacement patterns in the new text", () => {
  const edit = { path: "a.ts", oldText: "price", newText: "$&" };

  assert.equal(applyFileEditToText("price", edit), "$&");
});

test("refuses an old text that is missing or appears more than once", () => {
  const edit = { path: "a.ts", oldText: "x", newText: "y" };

  assert.throws(() => applyFileEditToText("nothing here", edit), /exactly once/);
  assert.throws(() => applyFileEditToText("x and x", edit), /exactly once/);
});

test("accepts valid edits and rejects anything else", () => {
  const edit = { path: "a.ts", oldText: "", newText: "x" };

  assert.deepEqual(validateFileEdits([edit]), [edit]);
  assert.throws(() => validateFileEdits([]), /not valid/);
  assert.throws(() => validateFileEdits([{ path: "", oldText: "", newText: "" }]), /not valid/);
  assert.throws(() => validateFileEdits("a.ts"), /not valid/);
});

test("finds every delete block of a reply with its path", () => {
  const reply = "Remove both:\n```delete src/old.ts\n```\n```delete  docs/old notes.md \n```\n```edit a.ts\n<<<<<<< old\nx\n=======\ny\n>>>>>>> new\n```";

  assert.deepEqual(findDeletedPaths(reply), ["src/old.ts", "docs/old notes.md"]);
});

test("a delete block with text inside is not a deletion", () => {
  assert.deepEqual(findDeletedPaths("```delete a.ts\nrm -rf /\n```"), []);
});

test("accepts valid deleted paths and rejects anything else", () => {
  assert.deepEqual(validateDeletedPaths(["a.ts"]), ["a.ts"]);
  assert.throws(() => validateDeletedPaths([]), /not valid/);
  assert.throws(() => validateDeletedPaths([""]), /not valid/);
  assert.throws(() => validateDeletedPaths([42]), /not valid/);
  assert.throws(() => validateDeletedPaths("a.ts"), /not valid/);
});
