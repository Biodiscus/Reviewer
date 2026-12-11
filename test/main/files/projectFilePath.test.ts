import assert from "node:assert/strict";
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { resolveProjectFilePath } from "../../../src/main/files/projectFilePath";

const NOT_A_PROJECT_FILE = /not a project file/;

let sandboxDirectory: string;
let projectDirectory: string;
let outsideDirectory: string;

beforeEach(async () => {
  sandboxDirectory = await realpath(await mkdtemp(path.join(tmpdir(), "reviewer-path-")));
  projectDirectory = path.join(sandboxDirectory, "project");
  outsideDirectory = path.join(sandboxDirectory, "outside");
  await mkdir(path.join(projectDirectory, "src"), { recursive: true });
  await mkdir(outsideDirectory);
  await writeFile(path.join(outsideDirectory, "secret.txt"), "secret");
});

afterEach(async () => {
  await rm(sandboxDirectory, { recursive: true, force: true });
});

test("resolves a file inside the project", async () => {
  assert.equal(await resolveProjectFilePath(projectDirectory, "src/a.ts"), path.join(projectDirectory, "src/a.ts"));
});

test("resolves a file in a folder that does not exist yet", async () => {
  assert.equal(await resolveProjectFilePath(projectDirectory, "new/deep/a.ts"), path.join(projectDirectory, "new/deep/a.ts"));
});

test("allows a file whose name starts with two dots", async () => {
  assert.equal(await resolveProjectFilePath(projectDirectory, "..notes.md"), path.join(projectDirectory, "..notes.md"));
});

test("rejects paths that leave the project", async () => {
  await assert.rejects(resolveProjectFilePath(projectDirectory, "../outside/secret.txt"), NOT_A_PROJECT_FILE);
  await assert.rejects(resolveProjectFilePath(projectDirectory, "src/../../outside/secret.txt"), NOT_A_PROJECT_FILE);
  await assert.rejects(resolveProjectFilePath(projectDirectory, path.join(outsideDirectory, "secret.txt")), NOT_A_PROJECT_FILE);
  await assert.rejects(resolveProjectFilePath(projectDirectory, "/etc/passwd"), NOT_A_PROJECT_FILE);
});

test("rejects a sibling folder whose name starts with the project name", async () => {
  await mkdir(`${projectDirectory}-backup`);

  await assert.rejects(resolveProjectFilePath(projectDirectory, "../project-backup/a.ts"), NOT_A_PROJECT_FILE);
});

test("rejects the project folder itself and the git folder in any letter case", async () => {
  await assert.rejects(resolveProjectFilePath(projectDirectory, "."), NOT_A_PROJECT_FILE);
  await assert.rejects(resolveProjectFilePath(projectDirectory, ".git/hooks/pre-commit"), NOT_A_PROJECT_FILE);
  await assert.rejects(resolveProjectFilePath(projectDirectory, ".GIT/hooks/pre-commit"), NOT_A_PROJECT_FILE);
});

test("rejects a link to a file outside the project", async () => {
  await symlink(path.join(outsideDirectory, "secret.txt"), path.join(projectDirectory, "link.txt"));

  await assert.rejects(resolveProjectFilePath(projectDirectory, "link.txt"), NOT_A_PROJECT_FILE);
});

test("rejects a file below a link to a folder outside the project", async () => {
  await symlink(outsideDirectory, path.join(projectDirectory, "src", "linked"));

  await assert.rejects(resolveProjectFilePath(projectDirectory, "src/linked/secret.txt"), NOT_A_PROJECT_FILE);
  await assert.rejects(resolveProjectFilePath(projectDirectory, "src/linked/new/a.ts"), NOT_A_PROJECT_FILE);
});

test("resolves dots before links, so the returned path is the one that was checked", async () => {
  await symlink(outsideDirectory, path.join(projectDirectory, "linked"));

  assert.equal(
    await resolveProjectFilePath(projectDirectory, "linked/../src/a.ts"),
    path.join(projectDirectory, "src/a.ts"),
  );
});

test("rejects a link to a missing target, because writing through it would create the target", async () => {
  await symlink(path.join(outsideDirectory, "missing"), path.join(projectDirectory, "dangling"));

  await assert.rejects(resolveProjectFilePath(projectDirectory, "dangling/a.ts"), /missing target/);
  await assert.rejects(resolveProjectFilePath(projectDirectory, "dangling"), /missing target/);
});

test("rejects a link to the git folder", async () => {
  await mkdir(path.join(projectDirectory, ".git"));
  await symlink(path.join(projectDirectory, ".git"), path.join(projectDirectory, "innocent"));

  await assert.rejects(resolveProjectFilePath(projectDirectory, "innocent/config"), NOT_A_PROJECT_FILE);
});

test("allows a link that stays inside the project", async () => {
  await writeFile(path.join(projectDirectory, "src", "a.ts"), "");
  await symlink(path.join(projectDirectory, "src"), path.join(projectDirectory, "alias"));

  assert.equal(await resolveProjectFilePath(projectDirectory, "alias/a.ts"), path.join(projectDirectory, "src/a.ts"));
});

test("follows a link in the project folder itself", async () => {
  const linkedProject = path.join(sandboxDirectory, "linked-project");
  await symlink(projectDirectory, linkedProject);

  assert.equal(await resolveProjectFilePath(linkedProject, "src/a.ts"), path.join(projectDirectory, "src/a.ts"));
  await assert.rejects(resolveProjectFilePath(linkedProject, "../outside/secret.txt"), NOT_A_PROJECT_FILE);
});
