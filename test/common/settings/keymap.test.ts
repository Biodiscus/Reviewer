import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_KEYMAP, describeAccelerator, type KeyInput, toAccelerator, validateKeymap } from "../../../src/common/settings/keymap";

const keyInput = (overrides: Partial<KeyInput>): KeyInput => ({
  key: "",
  code: "",
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...overrides,
});

test("a letter with modifiers becomes an accelerator in a fixed modifier order", () => {
  const input = keyInput({ key: "O", code: "KeyO", shiftKey: true, ctrlKey: true });

  assert.equal(toAccelerator(input), "CommandOrControl+Shift+O");
});

test("the command key counts as the control key", () => {
  const input = keyInput({ key: "o", code: "KeyO", metaKey: true });

  assert.equal(toAccelerator(input), "CommandOrControl+O");
});

test("a shifted digit is still named after the digit", () => {
  const input = keyInput({ key: "!", code: "Digit1", shiftKey: true });

  assert.equal(toAccelerator(input), "Shift+1");
});

test("named keys use the accelerator names", () => {
  assert.equal(toAccelerator(keyInput({ key: "ArrowDown", code: "ArrowDown", altKey: true })), "Alt+Down");
  assert.equal(toAccelerator(keyInput({ key: "Escape", code: "Escape" })), "Esc");
  assert.equal(toAccelerator(keyInput({ key: "+", code: "Equal", shiftKey: true })), "Shift+Plus");
  assert.equal(toAccelerator(keyInput({ key: ",", code: "Comma", ctrlKey: true })), "CommandOrControl+,");
});

test("a modifier key alone gives no accelerator", () => {
  assert.equal(toAccelerator(keyInput({ key: "Control", code: "ControlLeft", ctrlKey: true })), undefined);
});

test("a key without an accelerator name gives no accelerator", () => {
  assert.equal(toAccelerator(keyInput({ key: "Tab", code: "Tab" })), undefined);
});

test("the default keymap is valid", () => {
  assert.deepEqual(validateKeymap(DEFAULT_KEYMAP), DEFAULT_KEYMAP);
});

const invalidKeymaps: [string, Record<string, unknown>][] = [
  ["a missing action", { openFile: undefined }],
  ["a shortcut that is not a string", { openFile: 5 }],
  ["an unknown key name", { openFile: "CommandOrControl+Banana" }],
  ["an unknown modifier", { openFile: "Hyper+O" }],
  ["modifiers in the wrong order", { openFile: "Shift+CommandOrControl+O" }],
  ["a repeated modifier", { openFile: "Alt+Alt+O" }],
  ["a shortcut used by two actions", { openFile: DEFAULT_KEYMAP.openFolder }],
];

for (const [description, override] of invalidKeymaps) {
  test(`rejects ${description}`, () => {
    assert.throws(() => validateKeymap({ ...DEFAULT_KEYMAP, ...override }));
  });
}

test("the shared modifier is shown as Control away from macOS", () => {
  assert.equal(describeAccelerator("CommandOrControl+Shift+O", false), "Control+Shift+O");
});

test("the shared modifier is shown as Command on macOS", () => {
  assert.equal(describeAccelerator("CommandOrControl+Shift+O", true), "Command+Shift+O");
});
