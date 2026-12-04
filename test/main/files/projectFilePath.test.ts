import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { resolveProjectFilePath } from "../../../src/main/files/projectFilePath";

const projectDirectory = path.resolve("/work/project");

test("resolves a file inside the project", () => {
  assert.equal(resolveProjectFilePath(projectDirectory, "src/a.ts"), path.join(projectDirectory, "src/a.ts"));
});

test("allows a file whose name starts with two dots", () => {
  assert.equal(resolveProjectFilePath(projectDirectory, "..notes.md"), path.join(projectDirectory, "..notes.md"));
});

test("rejects paths that leave the project", () => {
  assert.throws(() => resolveProjectFilePath(projectDirectory, "../other/a.ts"), /not a project file/);
  assert.throws(() => resolveProjectFilePath(projectDirectory, "src/../../a.ts"), /not a project file/);
  assert.throws(() => resolveProjectFilePath(projectDirectory, "/etc/passwd"), /not a project file/);
});

test("rejects the project folder itself and the git folder", () => {
  assert.throws(() => resolveProjectFilePath(projectDirectory, "."), /not a project file/);
  assert.throws(() => resolveProjectFilePath(projectDirectory, ".git/hooks/pre-commit"), /not a project file/);
});
