import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import type { ReviewPaneCommand, ReviewPaneSnapshot } from "../../../src/common/ipc/reviewPaneMessages";
import type { EditorHost } from "../../../src/common/ipc/webviewMessages";
import type { ReviewerApi, Settings } from "../../../src/common/reviewerApi";
import { DEFAULT_SETTINGS } from "../../../src/common/settings/settings";
import { UI_SCALE_STEP_PERCENT } from "../../../src/common/settings/uiScale";
import { ProjectScreen } from "../../../src/renderer/screens/projectScreen.js";
import { pressKey, settle } from "../support/dom.js";
import { createFakeReviewerApi } from "../support/fakeReviewerApi.js";
import { CHANGED_FILE, CHANGED_PATH, DIFF_LINES, PROJECT_PATH } from "../support/project.js";

interface Opened {
  container: HTMLElement;
  topbar: HTMLElement;
  api: ReturnType<typeof createFakeReviewerApi>;
  callbacks: { projectChanged: () => void; settingsChanged: () => void; claudeStep: (step: { kind: "text"; text: string }) => void };
}

async function openProject(overrides: Partial<ReviewerApi> = {}): Promise<Opened> {
  const callbacks = {} as Opened["callbacks"];
  const api = createFakeReviewerApi({
    listChangedFiles: async () => [CHANGED_FILE],
    getFileDiff: async () => DIFF_LINES,
    getFullFileDiff: async () => DIFF_LINES,
    getChangedFileTree: async () => [{ kind: "file", name: "app.ts", changedFile: CHANGED_FILE }],
    onProjectChanged: (callback) => (callbacks.projectChanged = callback),
    onSettingsChanged: (callback) => (callbacks.settingsChanged = callback),
    onClaudeStep: (callback) => (callbacks.claudeStep = callback as Opened["callbacks"]["claudeStep"]),
    ...overrides,
  });
  const topbar = document.createElement("header");
  document.body.append(topbar);
  const container = await new ProjectScreen(api, { path: PROJECT_PATH, kind: "folder" }, topbar).render();
  document.body.append(container);
  await settle();
  return { container, topbar, api, callbacks };
}

async function saveCommentThroughUi(container: HTMLElement, text: string): Promise<void> {
  container.querySelector<HTMLElement>('[aria-label="Review on src/app.ts"]')!.click();
  await settle();
  const textarea = container.querySelector("textarea")!;
  textarea.value = text;
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
  container.querySelector<HTMLElement>('[aria-label="Save this comment"]')!.click();
  await settle();
}

beforeEach(() => {
  document.body.replaceChildren();
});

test("the project path, file list and changes overview are shown", async () => {
  const { container } = await openProject();

  assert.equal(container.querySelector(".project-header")!.textContent, PROJECT_PATH);
  assert.equal(container.querySelector(".file-explorer .file-name")!.textContent, "app.ts");
  assert.equal(container.querySelector(".changes-overview .file-path")!.textContent, CHANGED_PATH);
});

test("a loading message is shown until the changes arrive", async () => {
  let finishListing = () => {};
  const listChangedFiles = () => new Promise<[typeof CHANGED_FILE]>((resolve) => (finishListing = () => resolve([CHANGED_FILE])));
  const { container } = await openProject({ listChangedFiles });

  assert.equal(container.querySelector(".changes-overview .loading-state")!.textContent, "Loading changes…");
  assert.equal(container.querySelector(".changes-overview .empty-state"), null);

  finishListing();
  await settle();

  assert.equal(container.querySelector(".changes-overview .loading-state"), null);
  assert.equal(container.querySelector(".changes-overview .file-path")!.textContent, CHANGED_PATH);
});

test("the project is watched for changes", async () => {
  const watchProject = mock.fn(async (_projectPath: string) => {});
  await openProject({ watchProject });

  assert.deepEqual(watchProject.mock.calls[0].arguments, [PROJECT_PATH]);
});

test("the topbar gets buttons to show or hide the panes", async () => {
  const { topbar } = await openProject();

  assert.ok(topbar.querySelector('[aria-label="Show or hide the file list"]'));
  assert.ok(topbar.querySelector('[aria-label="Show or hide the review"]'));
});

test("hiding the file list collapses the sidebar", async () => {
  const { container, topbar } = await openProject();

  topbar.querySelector<HTMLElement>('[aria-label="Show or hide the file list"]')!.click();
  await settle();

  assert.ok(container.querySelector(".project-body.sidebar-collapsed"));
});

test("showing the review pane switches to review mode", async () => {
  const { container, topbar } = await openProject();

  topbar.querySelector<HTMLElement>('[aria-label="Show or hide the review"]')!.click();
  await settle();

  assert.ok(container.querySelector("main.review-mode"));
});

test("opening a file shows it in a closable tab", async () => {
  const { container } = await openProject();

  container.querySelector<HTMLElement>(".file-path")!.click();
  await settle();
  await settle();

  const tabs = [...container.querySelectorAll("[role=tab]")];
  assert.deepEqual(
    tabs.map((tab) => tab.textContent),
    ["Overview", "app.ts"],
  );
  assert.ok(container.querySelector('[aria-label="Close app.ts"]'));
});

test("closing the file tab goes back to the overview", async () => {
  const { container } = await openProject();
  container.querySelector<HTMLElement>(".file-path")!.click();
  await settle();
  await settle();

  container.querySelector<HTMLElement>('[aria-label="Close app.ts"]')!.click();
  await settle();

  assert.equal(container.querySelectorAll("[role=tab]").length, 1);
  assert.equal(container.querySelector("[role=tab][aria-selected=true]")!.textContent, "Overview");
});

test("streamed Claude steps from the main process show while the review is running", async () => {
  const { container, callbacks } = await openProject({ submitReview: () => new Promise(() => {}) });
  await saveCommentThroughUi(container, "Why?");
  container.querySelector<HTMLElement>('[aria-label="Send review to Claude"]')!.click();
  await settle();
  container.querySelector<HTMLElement>('[aria-label="Send"]')!.click();
  await settle();

  callbacks.claudeStep({ kind: "text", text: "Looking at app.ts" });
  await settle();

  assert.equal(container.querySelector(".claude-last-step")!.textContent, "Looking at app.ts");
});

test("a project change reloads the changed files", async () => {
  let changedFiles = [CHANGED_FILE];
  const { container, callbacks } = await openProject({ listChangedFiles: async () => changedFiles });

  changedFiles = [];
  callbacks.projectChanged();
  await settle();
  await settle();

  assert.equal(container.querySelector(".changes-overview .empty-state")!.textContent, "No changes.");
});

test("the send review shortcut submits the review", async () => {
  const submitReview = mock.fn(async () => []);
  const { container } = await openProject({ submitReview });
  await saveCommentThroughUi(container, "Why?");

  pressKey("Enter", { ctrlKey: true });
  await settle();

  assert.equal(submitReview.mock.callCount(), 1);
});

test("the zoom shortcut saves a larger interface scale", async () => {
  const saveSettings = mock.fn(async (_settings: unknown) => {});
  await openProject({ saveSettings });

  pressKey("=", { ctrlKey: true });
  await settle();

  const [savedSettings] = saveSettings.mock.calls[0].arguments as [Settings];
  assert.equal(savedSettings.uiScalePercent, DEFAULT_SETTINGS.uiScalePercent + UI_SCALE_STEP_PERCENT);
});

test("the next file shortcut selects the first changed file", async () => {
  const { container } = await openProject();

  pressKey("ArrowDown", { altKey: true });
  await settle();

  assert.equal(container.querySelector("li.file.selected")!.getAttribute("title"), CHANGED_PATH);
});

test("a setting change in the main process is applied", async () => {
  let settings = DEFAULT_SETTINGS;
  const { container, callbacks } = await openProject({ getSettings: async () => settings });

  settings = { ...DEFAULT_SETTINGS, diffFontSize: 24 };
  callbacks.settingsChanged();
  await settle();
  await settle();

  assert.equal(container.querySelector<HTMLElement>(".diff")!.style.fontSize, "24px");
});

function createEditorHost() {
  const host = {
    published: [] as ReviewPaneSnapshot[],
    openedInEditor: [] as string[],
    runCommand: (_command: ReviewPaneCommand) => {},
    openFile: (_path: string) => {},
    onFileOpened: (callback: (path: string) => void) => (host.openFile = callback),
    pendingPath: undefined as string | undefined,
    takePendingFile: async () => host.pendingPath,
    openFileInEditor: async (path: string) => void host.openedInEditor.push(path),
    openedFileViews: [] as string[],
    openFileView: async (path: string) => void host.openedFileViews.push(path),
    onReviewPaneCommand: (callback: (command: ReviewPaneCommand) => void) => (host.runCommand = callback),
    publishReviewPane: async (snapshot: ReviewPaneSnapshot) => void host.published.push(snapshot),
  };
  return host;
}

async function openProjectInEditor(editorHost: EditorHost, overrides: Partial<ReviewerApi> = {}) {
  const topbar = document.createElement("header");
  const api = createFakeReviewerApi({
    listChangedFiles: async () => [CHANGED_FILE],
    getFileDiff: async () => DIFF_LINES,
    ...overrides,
  });
  const container = await new ProjectScreen(api, { path: PROJECT_PATH, kind: "folder" }, topbar, editorHost).render();
  document.body.append(container);
  await settle();
  return { container, topbar };
}

test("beside the editor the file list and the review pane are left to the editor", async () => {
  const { container, topbar } = await openProjectInEditor(createEditorHost());

  await saveCommentThroughUi(container, "Why?");

  assert.ok(container.querySelector(".project-body.sidebar-collapsed"));
  assert.equal(container.querySelector(".project.review-mode"), null);
  assert.equal(topbar.children.length, 0);
  assert.equal(container.querySelector(".project-header"), null);
  assert.equal(container.querySelector(".tab-pane-header"), null);
});

test("beside the editor the keymap shortcuts are left to the editor", async () => {
  const saveSettings = mock.fn(async (_settings: unknown) => {});
  await openProjectInEditor(createEditorHost(), { saveSettings });

  pressKey("=", { ctrlKey: true });
  await settle();

  assert.equal(saveSettings.mock.callCount(), 0);
});

test("beside the editor the review is published for the editor's review pane", async () => {
  const editorHost = createEditorHost();
  const { container } = await openProjectInEditor(editorHost);

  await saveCommentThroughUi(container, "Why?");

  const [latestSnapshot] = editorHost.published.slice(-1);
  assert.deepEqual(
    latestSnapshot.threads.map((thread) => [thread.target.path, thread.messages[0].text]),
    [[CHANGED_PATH, "Why?"]],
  );
});

test("beside the editor a command from the review pane changes the review", async () => {
  const editorHost = createEditorHost();
  const { container } = await openProjectInEditor(editorHost);
  await saveCommentThroughUi(container, "Why?");

  editorHost.runCommand({ kind: "remove", target: { path: CHANGED_PATH } });
  await settle();

  assert.deepEqual(editorHost.published.at(-1)!.threads, []);
});

test("beside the editor a file opened there is scrolled to in the overview, not opened in a tab", async () => {
  const editorHost = createEditorHost();
  const { container } = await openProjectInEditor(editorHost);

  editorHost.openFile(CHANGED_PATH);
  await settle();

  assert.ok(container.querySelector("article[data-path]"));
  assert.equal(container.querySelector(".file-view"), null);
});

test("beside the editor a file asked for before the page loaded is not opened in a tab", async () => {
  const editorHost = createEditorHost();
  editorHost.pendingPath = CHANGED_PATH;

  const { container } = await openProjectInEditor(editorHost);

  assert.equal(container.querySelector(".file-view"), null);
});

test("beside the editor a file title in the overview opens the file in a tab of the editor", async () => {
  const editorHost = createEditorHost();
  const { container } = await openProjectInEditor(editorHost);

  container.querySelector<HTMLElement>("article[data-path] .file-path")!.click();
  await settle();

  assert.deepEqual(editorHost.openedFileViews, [CHANGED_PATH]);
  assert.equal(container.querySelector(".file-view"), null);
});

async function searchFor(container: HTMLElement, query: string): Promise<void> {
  pressKey("F", { ctrlKey: true });
  await settle();
  const input = container.querySelector<HTMLInputElement>(".find-bar input")!;
  input.value = query;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
}

test("the find bar counts the matches in the code and highlights them", async () => {
  const { container } = await openProject();

  await searchFor(container, "count");

  assert.equal(container.querySelector(".find-result")!.textContent, "1 of 2");
  assert.equal(CSS.highlights.get("find-active-match")!.size, 1);
  assert.equal(CSS.highlights.get("find-match")!.size, 1);
});

test("the find bar does not count the text of the file list or of itself", async () => {
  const { container } = await openProject();

  await searchFor(container, "app.ts");

  assert.equal(container.querySelector(".find-result")!.textContent, "No results");
});

test("the next match button moves to the next match", async () => {
  const { container } = await openProject();
  await searchFor(container, "count");

  container.querySelector<HTMLElement>('[aria-label="Next match"]')!.click();
  await settle();

  assert.equal(container.querySelector(".find-result")!.textContent, "2 of 2");
});

test("closing the find bar removes the highlights", async () => {
  const { container } = await openProject();
  await searchFor(container, "count");

  container.querySelector<HTMLElement>('[aria-label="Close find"]')!.click();
  await settle();

  assert.equal(container.querySelector(".find-bar"), null);
  assert.equal(CSS.highlights.has("find-match"), false);
});

test("a match in a collapsed file opens the file until the find bar closes", async () => {
  const { container } = await openProject();
  container.querySelector<HTMLElement>('[aria-label="Collapse or expand this file"]')!.click();
  await settle();

  await searchFor(container, "count");
  const isCollapsedWhileActive = container.querySelector("article")!.classList.contains("collapsed");
  container.querySelector<HTMLElement>('[aria-label="Close find"]')!.click();
  await settle();

  assert.equal(isCollapsedWhileActive, false);
  assert.equal(container.querySelector("article")!.classList.contains("collapsed"), true);
});
