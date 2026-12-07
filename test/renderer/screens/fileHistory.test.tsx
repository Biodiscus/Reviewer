import assert from "node:assert/strict";
import { mock, test } from "node:test";
import type { DiffLine, FileCommit } from "../../../src/common/reviewerApi";
import { FileHistory } from "../../../src/renderer/screens/fileHistory.js";
import { FileHistoryBar } from "../../../src/renderer/screens/fileHistoryBar.js";
import { h } from "../../../src/renderer/vendor/preact.js";
import { mount, settle } from "../support/dom.js";
import { createFakeReviewerApi } from "../support/fakeReviewerApi.js";

const COMMITS: FileCommit[] = [
  { id: "bbb222", shortId: "bbb", message: "second" },
  { id: "aaa111", shortId: "aaa", message: "first" },
];

const COMMIT_DIFF: DiffLine[] = [
  { kind: "header", text: "diff --git" },
  { kind: "hunk", text: "@@" },
  { kind: "added", text: "+new", newLineNumber: 1 },
  { kind: "context", text: " same", oldLineNumber: 1, newLineNumber: 2 },
];

function createHistory(overrides = {}) {
  const api = createFakeReviewerApi({
    getFileCommits: async () => COMMITS,
    getCommitFileDiff: async () => COMMIT_DIFF,
    ...overrides,
  });
  return new FileHistory(api, "/project", "a.ts");
}

test("loading lists the commits of the file", async () => {
  const history = createHistory();

  await history.loadCommits();

  assert.deepEqual(history.commits.value, COMMITS);
});

test("selecting a commit loads its diff and selects the commit", async () => {
  const history = createHistory();
  await history.loadCommits();

  await history.selectCommit("aaa111");

  assert.equal(history.selectedCommit.value, COMMITS[1]);
  assert.deepEqual(history.shownLines.map((line) => line.kind), ["added", "context"]);
});

test("selecting no commit goes back to the current file", async () => {
  const history = createHistory();
  await history.loadCommits();
  await history.selectCommit("aaa111");

  await history.selectCommit(undefined);

  assert.equal(history.selectedCommit.value, undefined);
});

test("showing the file content hides what the commit changed", async () => {
  const history = createHistory();
  await history.loadCommits();
  await history.selectCommit("aaa111");

  history.toggleShowingChanges();

  assert.equal(history.isShowingChanges.value, false);
  assert.ok(history.shownLines.every((line) => line.kind === "context"));
});

test("a commit that cannot be loaded is not selected and the user sees why", async () => {
  const alert = mock.fn((_message: string) => {});
  window.alert = alert;
  const history = createHistory({
    getCommitFileDiff: async () => {
      throw new Error("bad object");
    },
  });
  await history.loadCommits();

  await history.selectCommit("aaa111");

  assert.deepEqual(alert.mock.calls[0].arguments, ["bad object"]);
  assert.equal(history.selectedCommit.value, undefined);
});

test("reloading drops a selected commit that no longer exists", async () => {
  let commits = COMMITS;
  const history = createHistory({ getFileCommits: async () => commits });
  await history.loadCommits();
  await history.selectCommit("aaa111");

  commits = [COMMITS[0]];
  await history.loadCommits();

  assert.equal(history.selectedCommit.value, undefined);
});

test("the bar lists the current file and every commit", async () => {
  const history = createHistory();
  await history.loadCommits();

  const container = mount(<FileHistoryBar history={history} path="src/app.ts" />);

  assert.deepEqual(
    [...container.querySelectorAll("option")].map((option) => option.textContent),
    ["Current", "bbb second", "aaa first"],
  );
  assert.equal(container.querySelector("input[type=checkbox]"), null);
});

test("choosing a commit in the bar selects it and offers to show the changes", async () => {
  const history = createHistory();
  await history.loadCommits();
  const container = mount(<FileHistoryBar history={history} path="src/app.ts" />);
  const select = container.querySelector("select")!;

  select.value = "aaa111";
  select.dispatchEvent(new Event("change", { bubbles: true }));
  await settle();
  await settle();

  assert.equal(history.selectedCommit.value?.id, "aaa111");
  assert.ok(container.querySelector("input[type=checkbox]"));
});
