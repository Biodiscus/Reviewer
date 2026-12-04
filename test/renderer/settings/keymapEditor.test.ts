import assert from "node:assert/strict";
import { mock, test } from "node:test";
import type { Keymap } from "../../../src/common/reviewerApi";
import { DEFAULT_KEYMAP } from "../../../src/common/settings/keymap";
import { createKeymapEditor } from "../../../src/renderer/settings/keymapEditor.js";
import { settle } from "../support/dom.js";

function createEditor(keymap: Keymap = DEFAULT_KEYMAP) {
  const onChange = mock.fn(async (_keymap: Keymap) => {});
  const editor = createKeymapEditor(keymap, onChange);
  document.body.append(editor);
  const rows = [...editor.querySelectorAll<HTMLElement>(".keymap-row")];
  const rowFor = (label: string) => rows.find((row) => row.firstChild!.textContent === label)!;
  return { editor, onChange, rowFor };
}

function pressInInput(input: HTMLInputElement, init: KeyboardEventInit): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
  input.dispatchEvent(event);
  return event;
}

test("every action is listed with its current shortcut", () => {
  const { rowFor } = createEditor();

  assert.equal(rowFor("Send review to Claude").querySelector("input")!.value, "Control+Return");
  assert.equal(rowFor("Next changed file").querySelector("input")!.value, "Alt+Down");
});

test("pressing a new shortcut in the field binds it and reports the new keymap", async () => {
  const { rowFor, onChange } = createEditor();
  const input = rowFor("Send review to Claude").querySelector("input")!;

  const event = pressInInput(input, { key: "k", code: "KeyK", ctrlKey: true });
  await settle();

  assert.equal(event.defaultPrevented, true);
  assert.equal(input.value, "Control+K");
  assert.equal(onChange.mock.calls[0].arguments[0].sendReview, "CommandOrControl+K");
});

test("pressing only a modifier changes nothing", async () => {
  const { rowFor, onChange } = createEditor();

  pressInInput(rowFor("Zoom in").querySelector("input")!, { key: "Control", code: "ControlLeft", ctrlKey: true });
  await settle();

  assert.equal(onChange.mock.callCount(), 0);
});

test("a shortcut that another action already uses is refused with a message", async () => {
  const { editor, rowFor, onChange } = createEditor();
  const input = rowFor("Zoom in").querySelector("input")!;

  pressInInput(input, { key: "Enter", code: "Enter", ctrlKey: true });
  await settle();

  assert.equal(editor.querySelector(".keymap-error")!.textContent, 'Control+Return is already used by "Send review to Claude"');
  assert.equal(input.value, "Control+=");
  assert.equal(onChange.mock.callCount(), 0);
});

test("a successful change clears an earlier error", async () => {
  const { editor, rowFor } = createEditor();
  const input = rowFor("Zoom in").querySelector("input")!;
  pressInInput(input, { key: "Enter", code: "Enter", ctrlKey: true });
  await settle();

  pressInInput(input, { key: "k", code: "KeyK", ctrlKey: true });
  await settle();

  assert.equal(editor.querySelector(".keymap-error")!.textContent, "");
});

test("the reset button brings back the default shortcut", async () => {
  const keymap = { ...DEFAULT_KEYMAP, zoomIn: "CommandOrControl+K" };
  const { rowFor, onChange } = createEditor(keymap);
  const input = rowFor("Zoom in").querySelector("input")!;
  assert.equal(input.value, "Control+K");

  rowFor("Zoom in").querySelector<HTMLElement>('[aria-label="Reset to the default key"]')!.click();
  await settle();

  assert.equal(input.value, "Control+=");
  assert.equal(onChange.mock.calls[0].arguments[0].zoomIn, DEFAULT_KEYMAP.zoomIn);
});
