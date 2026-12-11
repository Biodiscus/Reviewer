import assert from "node:assert/strict";
import { access, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { ReviewService } from "../../../src/main/review/reviewService";
import type { ClaudeCli } from "../../../src/main/claude/claudeCli";

let sandboxDirectory: string;
let projectDirectory: string;
let outsideFile: string;
let service: ReviewService;

async function exists(filePath: string): Promise<boolean> {
  return access(filePath).then(
    () => true,
    () => false,
  );
}

beforeEach(async () => {
  sandboxDirectory = await realpath(await mkdtemp(path.join(tmpdir(), "reviewer-service-")));
  projectDirectory = path.join(sandboxDirectory, "project");
  outsideFile = path.join(sandboxDirectory, "outside.txt");
  await mkdir(path.join(projectDirectory, "src"), { recursive: true });
  await writeFile(outsideFile, "outside");
  const findProject = async () => ({ kind: "folder" as const, path: projectDirectory });
  service = new ReviewService(findProject, {} as ClaudeCli, { get: async () => ({}) as never });
});

afterEach(async () => {
  await rm(sandboxDirectory, { recursive: true, force: true });
});

test("deletes the files of the project that were asked for", async () => {
  await writeFile(path.join(projectDirectory, "src", "old.ts"), "old");
  await writeFile(path.join(projectDirectory, "keep.ts"), "keep");

  await service.deleteFiles("any", ["src/old.ts"]);

  assert.equal(await exists(path.join(projectDirectory, "src", "old.ts")), false);
  assert.equal(await exists(path.join(projectDirectory, "keep.ts")), true);
});

test("deletes nothing when one of the paths leaves the project", async () => {
  await writeFile(path.join(projectDirectory, "a.ts"), "a");

  await assert.rejects(service.deleteFiles("any", ["a.ts", "../outside.txt"]), /not a project file/);

  assert.equal(await exists(path.join(projectDirectory, "a.ts")), true);
  assert.equal(await exists(outsideFile), true);
});

test("does not delete a file outside the project through a link", async () => {
  await symlink(outsideFile, path.join(projectDirectory, "link.txt"));
  await symlink(sandboxDirectory, path.join(projectDirectory, "linked-folder"));

  await assert.rejects(service.deleteFiles("any", ["link.txt"]), /not a project file/);
  await assert.rejects(service.deleteFiles("any", ["linked-folder/outside.txt"]), /not a project file/);

  assert.equal(await exists(outsideFile), true);
});

test("does not delete a folder, the project folder or the git folder", async () => {
  await mkdir(path.join(projectDirectory, ".git"));
  await writeFile(path.join(projectDirectory, "src", "a.ts"), "a");

  await assert.rejects(service.deleteFiles("any", ["src"]));
  await assert.rejects(service.deleteFiles("any", ["."]), /not a project file/);
  await assert.rejects(service.deleteFiles("any", [".git"]), /not a project file/);

  assert.equal(await exists(path.join(projectDirectory, "src", "a.ts")), true);
  assert.equal(await exists(path.join(projectDirectory, ".git")), true);
});

test("rejects deletions that are not a list of paths", async () => {
  await assert.rejects(service.deleteFiles("any", "a.ts"), /not valid/);
  await assert.rejects(service.deleteFiles("any", []), /not valid/);
});

test("does not write a file outside the project through a link", async () => {
  await symlink(outsideFile, path.join(projectDirectory, "link.txt"));
  await symlink(sandboxDirectory, path.join(projectDirectory, "linked-folder"));

  await assert.rejects(
    service.applyFileEdits("any", [{ path: "link.txt", oldText: "outside", newText: "changed" }]),
    /not a project file/,
  );
  await assert.rejects(
    service.applyFileEdits("any", [{ path: "linked-folder/created.txt", oldText: "", newText: "new" }]),
    /not a project file/,
  );

  assert.equal(await readFile(outsideFile, "utf8"), "outside");
  assert.equal(await exists(path.join(sandboxDirectory, "created.txt")), false);
});
