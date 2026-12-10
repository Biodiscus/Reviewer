import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFileTree, filterFileTree, listFilePaths, sortInTreeOrder } from "../../../src/common/files/fileTree";

const readme = { status: " M", path: "README.md" };
const mainFile = { status: " M", path: "src/main/main.ts" };
const menuFile = { status: "??", path: "src/main/menu.ts" };
const renderedFile = { status: " M", path: "src/renderer/index.ts" };

test("no changed files give an empty tree", () => {
  assert.deepEqual(buildFileTree([]), []);
});

test("files in the same folder share one folder node", () => {
  const result = buildFileTree([mainFile, menuFile]);

  assert.deepEqual(result, [
    {
      kind: "folder",
      name: "src/main",
      children: [
        { kind: "file", name: "main.ts", changedFile: mainFile },
        { kind: "file", name: "menu.ts", changedFile: menuFile },
      ],
    },
  ]);
});

test("a folder holding only one folder is shown as a single row", () => {
  const result = buildFileTree([mainFile]);

  assert.deepEqual(result, [
    { kind: "folder", name: "src/main", children: [{ kind: "file", name: "main.ts", changedFile: mainFile }] },
  ]);
});

test("a folder with several children keeps its own name", () => {
  const result = buildFileTree([mainFile, renderedFile]);

  assert.deepEqual(result, [
    {
      kind: "folder",
      name: "src",
      children: [
        { kind: "folder", name: "main", children: [{ kind: "file", name: "main.ts", changedFile: mainFile }] },
        { kind: "folder", name: "renderer", children: [{ kind: "file", name: "index.ts", changedFile: renderedFile }] },
      ],
    },
  ]);
});

test("folders are listed before files", () => {
  const result = buildFileTree([readme, mainFile]);

  assert.deepEqual(
    result.map((node) => node.name),
    ["src/main", "README.md"],
  );
});

test("the file paths of a tree are listed in the order they are shown", () => {
  const tree = buildFileTree([readme, mainFile, menuFile, renderedFile]);

  assert.deepEqual(listFilePaths(tree), [
    "src/main/main.ts",
    "src/main/menu.ts",
    "src/renderer/index.ts",
    "README.md",
  ]);
});

test("changed files are sorted in the order the tree shows them", () => {
  const result = sortInTreeOrder([readme, mainFile, renderedFile, menuFile]);

  assert.deepEqual(result, [mainFile, menuFile, renderedFile, readme]);
});

test("filtering a tree drops the hidden files and the folders left empty", () => {
  const tree = buildFileTree([readme, mainFile, menuFile, renderedFile]);

  const result = filterFileTree(tree, (path) => path !== menuFile.path && !path.startsWith("src/renderer"));

  assert.deepEqual(listFilePaths(result), [mainFile.path, readme.path]);
  assert.equal(result.filter((node) => node.kind === "folder").length, 1);
});
