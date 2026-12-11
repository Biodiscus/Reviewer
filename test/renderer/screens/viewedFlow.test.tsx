import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { act } from "preact/test-utils";
import { FileExplorer } from "../../../src/renderer/screens/fileExplorer.js";
import { FileSection } from "../../../src/renderer/screens/fileSection.js";
import { h } from "../../../src/renderer/vendor/preact.js";
import { mount, settle } from "../support/dom.js";
import { CHANGED_FILE, CHANGED_PATH, loadProjectModel } from "../support/project.js";

const observerCallbacks: IntersectionObserverCallback[] = [];

class ControlledIntersectionObserver {
  constructor(private readonly callback: IntersectionObserverCallback) {
    observerCallbacks.push(callback);
  }
  observe(): void {}
  disconnect(): void {
    observerCallbacks.splice(observerCallbacks.indexOf(this.callback), 1);
  }
}

const VISIBLE = { isIntersecting: true };
const ABOVE = { isIntersecting: false, boundingClientRect: { bottom: 10 }, rootBounds: { top: 50 } };
const BELOW = { isIntersecting: false, boundingClientRect: { bottom: 900 }, rootBounds: { top: 50 } };

async function reportSectionPosition(...positions: object[]): Promise<void> {
  for (const position of positions) {
    await act(() => [...observerCallbacks].forEach((callback) => callback([position] as IntersectionObserverEntry[], undefined as never)));
  }
}

async function mountSection() {
  const { model } = await loadProjectModel();
  const container = mount(
    <div>
      <FileSection model={model} fileChange={model.fileChanges.value[0]} />
      <div />
    </div>,
  );
  return { container, model };
}

beforeEach(() => {
  document.body.replaceChildren();
  observerCallbacks.length = 0;
  globalThis.IntersectionObserver = ControlledIntersectionObserver as unknown as typeof IntersectionObserver;
});

test("a file that was on screen and scrolled out of the top is marked viewed without collapsing", async () => {
  const { container, model } = await mountSection();

  await reportSectionPosition(VISIBLE, ABOVE);

  assert.equal(model.viewedPaths.value.has(CHANGED_PATH), true);
  assert.equal(container.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked, true);
  assert.equal(model.collapsedPaths.value.has(CHANGED_PATH), false);
});

test("a file that was jumped over without being seen is not marked viewed", async () => {
  const { model } = await mountSection();

  await reportSectionPosition(ABOVE);

  assert.equal(model.viewedPaths.value.has(CHANGED_PATH), false);
});

test("a file that scrolls out of the bottom is not marked viewed", async () => {
  const { model } = await mountSection();

  await reportSectionPosition(VISIBLE, BELOW);

  assert.equal(model.viewedPaths.value.has(CHANGED_PATH), false);
});

test("scrolling past does not mark a file viewed when the setting is off", async () => {
  const { model } = await mountSection();
  model.settings.value = { ...model.settings.value, markViewedOnScroll: false };

  await reportSectionPosition(VISIBLE, ABOVE);

  assert.equal(model.viewedPaths.value.has(CHANGED_PATH), false);
});

test("scrolling past does not mark a file viewed that was collapsed on purpose", async () => {
  const { model } = await mountSection();
  model.setSectionCollapsed(CHANGED_PATH, true);

  await reportSectionPosition(VISIBLE, ABOVE);

  assert.equal(model.viewedPaths.value.has(CHANGED_PATH), false);
});

test("unticking an automatically viewed file keeps it unviewed when it is scrolled past again", async () => {
  const { container, model } = await mountSection();
  await reportSectionPosition(VISIBLE, ABOVE);

  container.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
  await settle();
  await reportSectionPosition(VISIBLE, ABOVE);

  assert.equal(model.viewedPaths.value.has(CHANGED_PATH), false);
});

test("the explorer marks each viewed file", async () => {
  const otherFile = { ...CHANGED_FILE, path: "src/other.ts" };
  const { model } = await loadProjectModel({
    listChangedFiles: async () => [CHANGED_FILE, otherFile],
    getChangedFileTree: async () => [
      { kind: "file", name: "app.ts", changedFile: CHANGED_FILE },
      { kind: "file", name: "other.ts", changedFile: otherFile },
    ],
  });
  const container = mount(<FileExplorer model={model} />);

  model.setFileViewed(CHANGED_PATH, true);
  await settle();

  assert.equal(container.querySelectorAll(".viewed-marker").length, 1);
});
