import assert from "node:assert/strict";
import { test } from "node:test";
import { h, createRef } from "../../../src/renderer/vendor/preact.js";
import { ReviewPaneSplitter, SidebarSplitter } from "../../../src/renderer/ui/splitter.js";
import { mount, settle } from "../support/dom.js";

const BODY_LEFT = 100;
const BODY_RIGHT = 900;

function mountSplitter(Splitter: typeof SidebarSplitter) {
  const body = document.createElement("div");
  body.getBoundingClientRect = () => ({ left: BODY_LEFT, right: BODY_RIGHT }) as DOMRect;
  const bodyRef = createRef<HTMLElement>();
  bodyRef.current = body;
  const container = mount(<Splitter bodyRef={bodyRef} />);
  const splitter = container.querySelector<HTMLElement>("[role=separator]")!;
  splitter.setPointerCapture = () => {};
  splitter.hasPointerCapture = () => true;
  return { body, splitter, container };
}

function movePointer(splitter: HTMLElement, clientX: number): void {
  splitter.dispatchEvent(new MouseEvent("pointermove", { clientX, bubbles: true }));
}

test("dragging the sidebar splitter sets the sidebar width from the left edge", () => {
  const { body, splitter } = mountSplitter(SidebarSplitter);

  movePointer(splitter, 350);

  assert.equal(body.style.getPropertyValue("--sidebar-width"), "250px");
});

test("dragging the review splitter sets the review width from the right edge", () => {
  const { body, splitter } = mountSplitter(ReviewPaneSplitter);

  movePointer(splitter, 700);

  assert.equal(body.style.getPropertyValue("--review-pane-width"), "200px");
});

test("the body shows it is being resized while the pointer is down", async () => {
  const { body, splitter } = mountSplitter(SidebarSplitter);

  splitter.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
  await settle();
  assert.equal(body.classList.contains("resizing"), true);
  assert.ok(splitter.classList.contains("dragging"));

  splitter.dispatchEvent(new Event("lostpointercapture"));
  await settle();
  assert.equal(body.classList.contains("resizing"), false);
  assert.equal(splitter.classList.contains("dragging"), false);
});

test("double clicking the splitter restores the default width", () => {
  const { body, splitter } = mountSplitter(SidebarSplitter);
  movePointer(splitter, 350);

  splitter.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));

  assert.equal(body.style.getPropertyValue("--sidebar-width"), "");
});
