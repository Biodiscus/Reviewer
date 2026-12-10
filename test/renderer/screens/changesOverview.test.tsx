import assert from "node:assert/strict";
import { test } from "node:test";
import { GENERAL_COMMENT_TARGET } from "../../../src/common/review/reviewComments";
import { ChangesOverview } from "../../../src/renderer/screens/changesOverview.js";
import { h } from "../../../src/renderer/vendor/preact.js";
import { mount, settle } from "../support/dom.js";
import { addComment, CHANGED_FILE, loadProjectModel } from "../support/project.js";

async function mountOverview(changedPaths: string[]) {
  const changedFiles = changedPaths.map((path) => ({ ...CHANGED_FILE, path }));
  const { model } = await loadProjectModel({ listChangedFiles: async () => changedFiles });
  const container = mount(<ChangesOverview model={model} isHidden={false} />);
  return { container, model };
}

function listSectionPaths(container: HTMLElement): (string | undefined)[] {
  return [...container.querySelectorAll<HTMLElement>("article")].map((section) => section.dataset.path);
}

test("test files are hidden until the toggle button shows them", async () => {
  const { container } = await mountOverview(["src/app.ts", "src/app.test.ts"]);
  assert.deepEqual(listSectionPaths(container), ["src/app.ts"]);

  container.querySelector<HTMLElement>('button[title="Show 1 hidden files"]')!.click();
  await settle();

  assert.deepEqual(listSectionPaths(container), ["src/app.ts", "src/app.test.ts"]);
  assert.ok(container.querySelector('button[title="Hide the hidden files"]'));
});

test("without hidden files there is no toggle button", async () => {
  const { container } = await mountOverview(["src/app.ts"]);

  assert.equal(container.querySelector('button[title$="hidden files"]'), null);
});

test("when every file is hidden the overview says so", async () => {
  const { container } = await mountOverview(["src/app.test.ts"]);

  assert.equal(container.querySelector(".empty-state")!.textContent, "All changed files are hidden.");
});

test("a shown hidden file is marked, a regular file is not", async () => {
  const { container, model } = await mountOverview(["src/app.ts", "src/app.test.ts"]);
  model.areHiddenFilesShown.value = true;
  await settle();

  const markedPaths = [...container.querySelectorAll<HTMLElement>("article")]
    .filter((section) => section.querySelector(".hidden-file-marker"))
    .map((section) => section.dataset.path);
  assert.deepEqual(markedPaths, ["src/app.test.ts"]);
});

test("a general comment is shown above the files", async () => {
  const { container, model } = await mountOverview(["src/app.ts"]);

  await addComment(model, GENERAL_COMMENT_TARGET, "Overall");
  await settle();

  assert.equal(container.querySelector(".comment-panel-header")!.textContent?.trim(), "Review on General comment");
  assert.ok(container.querySelector(".comment-panel")!.compareDocumentPosition(container.querySelector("article")!) & Node.DOCUMENT_POSITION_FOLLOWING);
});
