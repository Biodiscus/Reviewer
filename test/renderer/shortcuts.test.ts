import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import type { KeymapAction } from "../../src/common/reviewerApi";
import { DEFAULT_KEYMAP } from "../../src/common/settings/keymap";
import { listenForShortcuts } from "../../src/renderer/shortcuts.js";
import { pressKey, settle } from "./support/dom.js";

function createView(): HTMLElement {
  const view = document.createElement("div");
  document.body.append(view);
  return view;
}

beforeEach(() => {
  document.body.replaceChildren();
});

test("a pressed shortcut runs the handler of its action", () => {
  const handler = mock.fn();
  listenForShortcuts(createView(), () => DEFAULT_KEYMAP, new Map([["sendReview", handler]]));

  pressKey("Enter", { ctrlKey: true });

  assert.equal(handler.mock.callCount(), 1);
});

test("a shortcut that is bound to nothing does nothing", () => {
  const handler = mock.fn();
  listenForShortcuts(createView(), () => DEFAULT_KEYMAP, new Map([["sendReview", handler]]));

  pressKey("q", { ctrlKey: true });

  assert.equal(handler.mock.callCount(), 0);
});

test("the keymap is read again for every key press", () => {
  const handler = mock.fn();
  let keymap = DEFAULT_KEYMAP;
  listenForShortcuts(createView(), () => keymap, new Map([["sendReview", handler]]));

  keymap = { ...DEFAULT_KEYMAP, sendReview: "CommandOrControl+K" };
  pressKey("Enter", { ctrlKey: true });
  pressKey("k", { ctrlKey: true, code: "KeyK" });

  assert.equal(handler.mock.callCount(), 1);
});

test("a handled shortcut is kept from the browser", () => {
  listenForShortcuts(createView(), () => DEFAULT_KEYMAP, new Map([["sendReview", () => {}]]));
  const event = new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, cancelable: true });

  document.dispatchEvent(event);

  assert.equal(event.defaultPrevented, true);
});

test("only the first matching action runs", () => {
  const first = mock.fn();
  const second = mock.fn();
  const handlers = new Map<KeymapAction, () => void>([
    ["sendReview", first],
    ["zoomIn", second],
  ]);
  listenForShortcuts(createView(), () => ({ ...DEFAULT_KEYMAP, zoomIn: DEFAULT_KEYMAP.sendReview }), handlers);

  pressKey("Enter", { ctrlKey: true });

  assert.equal(first.mock.callCount(), 1);
  assert.equal(second.mock.callCount(), 0);
});

test("a failing handler is reported and does not break the next shortcut", async () => {
  const consoleError = mock.method(console, "error", () => {});
  const sendReview = () => Promise.reject(new Error("boom"));
  const zoomIn = mock.fn();
  listenForShortcuts(createView(), () => DEFAULT_KEYMAP, new Map<KeymapAction, () => void | Promise<void>>([["sendReview", sendReview], ["zoomIn", zoomIn]]));

  pressKey("Enter", { ctrlKey: true });
  await settle();
  pressKey("=", { ctrlKey: true });

  assert.equal(consoleError.mock.callCount(), 1);
  assert.equal(zoomIn.mock.callCount(), 1);
  consoleError.mock.restore();
});

test("shortcuts stop working once the view has left the page", () => {
  const handler = mock.fn();
  const view = createView();
  listenForShortcuts(view, () => DEFAULT_KEYMAP, new Map([["sendReview", handler]]));
  view.remove();

  pressKey("Enter", { ctrlKey: true });

  assert.equal(handler.mock.callCount(), 0);
});
