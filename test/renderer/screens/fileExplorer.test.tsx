import assert from "node:assert/strict";
import { test } from "node:test";
import type { FileTreeNode } from "../../../src/common/reviewerApi";
import { FileExplorer } from "../../../src/renderer/screens/fileExplorer.js";
import { h } from "../../../src/renderer/vendor/preact.js";
import { mount, settle } from "../support/dom.js";
import { loadProjectModel } from "../support/project.js";

const FILE_TREE: FileTreeNode[] = [
  {
    kind: "folder",
    name: "src",
    children: [{ kind: "file", name: "app.ts", changedFile: { path: "src/app.ts", status: "M" } }],
  },
  { kind: "file", name: "notes.md", changedFile: { path: "notes.md", status: "??" } },
];

async function mountExplorer() {
  const { model } = await loadProjectModel({ getChangedFileTree: async () => FILE_TREE });
  const container = mount(<FileExplorer model={model} />);
  return { container, model };
}

test("folders and files are listed as a tree", async () => {
  const { container } = await mountExplorer();

  assert.equal(container.querySelector("details summary")!.textContent, "src");
  assert.deepEqual(
    [...container.querySelectorAll(".file-name")].map((name) => name.textContent),
    ["app.ts", "notes.md"],
  );
});

test("each file shows the icon of its language", async () => {
  const { container } = await mountExplorer();

  const iconSources = [...container.querySelectorAll("li.file .file-type-icon")].map((icon) => icon.getAttribute("src"));
  assert.deepEqual(iconSources, ["assets/file-icons/typescript.svg", "assets/file-icons/markdown.svg"]);
});

test("each file shows how it changed", async () => {
  const { container } = await mountExplorer();

  const statuses = [...container.querySelectorAll<HTMLElement>(".file-status")];
  assert.deepEqual(
    statuses.map((status) => [status.textContent, status.title, status.dataset.change]),
    [
      ["M", "Modified", "modified"],
      ["A", "Added", "added"],
    ],
  );
});

test("clicking a file selects it and marks it as selected", async () => {
  const { container, model } = await mountExplorer();

  container.querySelector<HTMLElement>('li.file[title="notes.md"]')!.click();
  await settle();

  assert.equal(model.selectedPath.value, "notes.md");
  assert.equal(container.querySelector("li.file.selected")!.getAttribute("title"), "notes.md");
});

test("a shown hidden file is marked in the tree", async () => {
  const { model } = await loadProjectModel({
    getChangedFileTree: async () => [
      { kind: "file", name: "app.ts", changedFile: { path: "app.ts", status: "M" } },
      { kind: "file", name: "app.test.ts", changedFile: { path: "app.test.ts", status: "M" } },
    ],
  });
  model.areHiddenFilesShown.value = true;
  const container = mount(<FileExplorer model={model} />);

  const markedTitles = [...container.querySelectorAll("li.file")]
    .filter((item) => item.querySelector(".hidden-file-marker"))
    .map((item) => item.getAttribute("title"));
  assert.deepEqual(markedTitles, ["app.test.ts"]);
});
