import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { showContextMenu } from "../../../src/renderer/ui/contextMenu.js";

function openMenu(run = mock.fn()) {
  const event = new MouseEvent("contextmenu", { clientX: 10, clientY: 20, cancelable: true });
  showContextMenu([{ label: "Edit", run }, { label: "Delete", run: () => {} }], event);
  return { event, run };
}

beforeEach(() => {
  document.body.replaceChildren();
});

test("the menu lists its items and cancels the browser menu", () => {
  const { event } = openMenu();

  const labels = [...document.querySelectorAll("[role=menuitem]")].map((item) => item.textContent);
  assert.deepEqual(labels, ["Edit", "Delete"]);
  assert.equal(event.defaultPrevented, true);
});

test("the menu opens where the pointer is", () => {
  openMenu();

  const menu = document.querySelector<HTMLElement>(".context-menu")!;
  assert.equal(menu.style.left, "10px");
  assert.equal(menu.style.top, "20px");
});

test("choosing an item runs it and closes the menu", () => {
  const { run } = openMenu();

  document.querySelector<HTMLElement>("[role=menuitem]")!.click();

  assert.equal(run.mock.callCount(), 1);
  assert.equal(document.querySelector(".context-menu"), null);
});

test("pressing escape closes the menu without running anything", () => {
  const { run } = openMenu();

  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));

  assert.equal(document.querySelector(".context-menu"), null);
  assert.equal(run.mock.callCount(), 0);
});

test("pressing outside the menu closes it", () => {
  openMenu();

  document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));

  assert.equal(document.querySelector(".context-menu"), null);
});

test("pressing inside the menu keeps it open", () => {
  openMenu();

  document.querySelector(".context-menu")!.dispatchEvent(new Event("pointerdown", { bubbles: true }));

  assert.ok(document.querySelector(".context-menu"));
  document.querySelector(".context-menu")!.remove();
});

test("losing the window focus closes the menu", () => {
  openMenu();

  window.dispatchEvent(new Event("blur"));

  assert.equal(document.querySelector(".context-menu"), null);
});
