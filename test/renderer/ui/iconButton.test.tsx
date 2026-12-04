import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { h } from "../../../src/renderer/vendor/preact.js";
import { createIconButton } from "../../../src/renderer/ui/icon.js";
import { Icon, IconButton } from "../../../src/renderer/ui/iconButton.js";
import { mount } from "../support/dom.js";

test("an icon button is named by its label for both tooltip and screen readers", () => {
  const container = mount(<IconButton name="check" label="Save" onClick={() => {}} />);

  const button = container.querySelector("button")!;
  assert.equal(button.title, "Save");
  assert.equal(button.getAttribute("aria-label"), "Save");
  assert.ok(button.querySelector("svg.icon"));
});

test("clicking an icon button calls its handler", () => {
  const onClick = mock.fn();
  const container = mount(<IconButton name="check" label="Save" onClick={onClick} />);

  container.querySelector("button")!.click();

  assert.equal(onClick.mock.callCount(), 1);
});

test("an icon button can show text next to its icon", () => {
  const container = mount(
    <IconButton name="check" label="Save" onClick={() => {}}>
      3
    </IconButton>,
  );

  assert.equal(container.querySelector("button")!.textContent, "3");
});

test("an icon is hidden from screen readers and draws the lucide shape", () => {
  const container = mount(<Icon name="check" class="extra" />);

  const icon = container.querySelector("svg")!;
  assert.equal(icon.getAttribute("aria-hidden"), "true");
  assert.equal(icon.getAttribute("class"), "icon extra");
  assert.ok(icon.querySelector("path"));
});

test("a button made without Preact has the same label and icon", () => {
  const button = createIconButton("check", "Save");

  assert.equal(button.title, "Save");
  assert.equal(button.getAttribute("aria-label"), "Save");
  assert.ok(button.querySelector("svg.icon path"));
});
