import { BrowserWindow, dialog, ipcMain } from "electron";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseDiff } from "../../common/git/diffLines";
import { buildFileTree, sortInTreeOrder } from "../../common/files/fileTree";
import type {
  Attachment,
  ChangedFile,
  ClaudeStep,
  DiffLine,
  FileCommit,
  FileTreeNode,
  IpcChannel,
  RecentEntry,
  ReviewReply,
} from "../../common/reviewerApi";
import { validateSettings } from "../../common/settings/settings";
import { applyFileEditToText, validateFileEdits, type FileEdit } from "../../common/review/fileEdits";
import { applySuggestionToText, validateSuggestionRequest } from "../../common/review/suggestion";
import { validateTitleBarColors } from "../../common/settings/titleBarColors";
import type { ApplicationMenu } from "../windows/applicationMenu";
import { applyTheme } from "../windows/applyTheme";
import { chooseAndRemember } from "./chooseEntry";
import type { ClaudeCli } from "../claude/claudeCli";
import { resolveProjectFilePath } from "../files/projectFilePath";
import { GitRepository } from "../git/gitRepository";
import type { ProjectWatchers } from "../git/projectWatchers";
import type { ProjectWindows } from "../windows/projectWindows";
import type { AttachmentStore } from "../storage/attachmentStore";
import type { RecentEntriesStore } from "../storage/recentEntriesStore";
import type { SettingsStore } from "../storage/settingsStore";
import type { UpdateChecker } from "../updates/updateChecker";

export function registerIpcHandlers(
  recentEntries: RecentEntriesStore,
  applicationMenu: ApplicationMenu,
  settingsStore: SettingsStore,
  projectWindows: ProjectWindows,
  projectWatchers: ProjectWatchers,
  claudeCli: ClaudeCli,
  attachmentStore: AttachmentStore,
  updateChecker: UpdateChecker,
): void {
  async function chooseAndShow(window: BrowserWindow, kind: RecentEntry["kind"]): Promise<void> {
    const entry = await chooseAndRemember(window, recentEntries, kind);
    if (entry) {
      await projectWindows.show(entry, window);
    }
    await applicationMenu.refresh();
  }

  async function findProject(projectPath: unknown): Promise<RecentEntry> {
    const entries = await recentEntries.list();
    const project = entries.find((entry) => entry.path === projectPath);
    if (!project) {
      throw new Error(`Rejected request for a path that is not a recent entry: ${projectPath}`);
    }
    return project;
  }

  async function findProjectDirectory(projectPath: unknown): Promise<string> {
    const project = await findProject(projectPath);
    return project.kind === "folder" ? project.path : path.dirname(project.path);
  }

  async function openGitRepository(projectPath: unknown): Promise<GitRepository> {
    return new GitRepository(await findProjectDirectory(projectPath));
  }

  async function watchProject(window: BrowserWindow, projectPath: unknown): Promise<void> {
    projectWatchers.watch(window, await findProjectDirectory(projectPath));
  }

  async function listChangedFiles(projectPath: unknown): Promise<ChangedFile[]> {
    const project = await findProject(projectPath);
    const repository = await openGitRepository(projectPath);
    const changedFiles = project.kind === "file" ? await repository.listChangedFile(project.path) : await repository.listChangedFiles();
    return sortInTreeOrder(changedFiles);
  }

  async function getChangedFileTree(projectPath: unknown): Promise<FileTreeNode[]> {
    return buildFileTree(await listChangedFiles(projectPath));
  }

  async function findChangedFile(repository: GitRepository, filePath: unknown): Promise<ChangedFile> {
    const changedFiles = await repository.listChangedFiles();
    const changedFile = changedFiles.find((candidate) => candidate.path === filePath);
    if (!changedFile) {
      throw new Error(`Rejected request for a file that is not changed: ${filePath}`);
    }
    return changedFile;
  }

  async function getFileDiff(projectPath: unknown, filePath: unknown): Promise<DiffLine[]> {
    const repository = await openGitRepository(projectPath);
    const changedFile = await findChangedFile(repository, filePath);
    return parseDiff(await repository.getFileDiff(changedFile));
  }

  async function getFullFileDiff(projectPath: unknown, filePath: unknown): Promise<DiffLine[]> {
    const repository = await openGitRepository(projectPath);
    const changedFile = await findChangedFile(repository, filePath);
    return parseDiff(await repository.getFullFileDiff(changedFile));
  }

  async function getFileCommits(projectPath: unknown, filePath: unknown): Promise<FileCommit[]> {
    const repository = await openGitRepository(projectPath);
    const changedFile = await findChangedFile(repository, filePath);
    return repository.listFileCommits(changedFile);
  }

  async function getCommitFileDiff(projectPath: unknown, filePath: unknown, commitId: unknown): Promise<DiffLine[]> {
    const repository = await openGitRepository(projectPath);
    const changedFile = await findChangedFile(repository, filePath);
    const commits = await repository.listFileCommits(changedFile);
    const commit = commits.find((candidate) => candidate.id === commitId);
    if (!commit) {
      throw new Error(`Rejected request for a commit that did not change the file: ${commitId}`);
    }
    return parseDiff(await repository.getCommitFileDiff(changedFile, commit));
  }

  async function applySuggestion(projectPath: unknown, filePath: unknown, request: unknown): Promise<void> {
    const validRequest = validateSuggestionRequest(request);
    const repository = await openGitRepository(projectPath);
    const changedFile = await findChangedFile(repository, filePath);
    const absolutePath = await repository.resolveFilePath(changedFile);
    const fileText = await readFile(absolutePath, "utf8");
    await writeFile(absolutePath, applySuggestionToText(fileText, validRequest));
  }

  async function readTextForEdit(absolutePath: string, edit: FileEdit): Promise<string> {
    try {
      return await readFile(absolutePath, "utf8");
    } catch (error) {
      const isNewFile = (error as NodeJS.ErrnoException).code === "ENOENT" && edit.oldText === "";
      if (isNewFile) {
        return "";
      }
      throw error;
    }
  }

  async function applyFileEdits(projectPath: unknown, request: unknown): Promise<void> {
    const edits = validateFileEdits(request);
    const projectDirectory = await findProjectDirectory(projectPath);
    const newTexts = new Map<string, string>();
    for (const edit of edits) {
      const absolutePath = resolveProjectFilePath(projectDirectory, edit.path);
      const currentText = newTexts.get(absolutePath) ?? (await readTextForEdit(absolutePath, edit));
      newTexts.set(absolutePath, applyFileEditToText(currentText, edit));
    }
    for (const [absolutePath, newText] of newTexts) {
      await mkdir(path.dirname(absolutePath), { recursive: true });
      await writeFile(absolutePath, newText);
    }
  }

  async function chooseAttachments(window: BrowserWindow): Promise<Attachment[]> {
    const choice = await dialog.showOpenDialog(window, { properties: ["openFile", "multiSelections"] });
    return Promise.all(choice.filePaths.map((filePath) => attachmentStore.copyFile(filePath)));
  }

  async function saveSettings(settings: unknown): Promise<void> {
    const validSettings = validateSettings(settings);
    await settingsStore.save(validSettings);
    applyTheme(validSettings);
    await applicationMenu.refresh();
    for (const window of BrowserWindow.getAllWindows()) {
      projectWindows.applyScale(window, validSettings.uiScalePercent);
      window.webContents.send("settings:changed" satisfies IpcChannel);
    }
  }

  async function submitReview(window: BrowserWindow, projectPath: unknown, prompt: unknown): Promise<ReviewReply[]> {
    if (typeof prompt !== "string" || prompt.trim() === "") {
      throw new Error("Rejected review submission without a prompt");
    }
    const { claudeModel, claudeEffort } = await settingsStore.get();
    const projectDirectory = await findProjectDirectory(projectPath);
    const sendStep = (step: ClaudeStep) => window.webContents.send("claude:step" satisfies IpcChannel, step);
    return claudeCli.replyToReview(projectDirectory, prompt, claudeModel, claudeEffort, sendStep);
  }

  async function popupMenu(window: BrowserWindow, label: unknown, x: unknown, y: unknown): Promise<void> {
    if (typeof label !== "string" || typeof x !== "number" || typeof y !== "number") {
      throw new Error("Rejected menu popup with invalid arguments");
    }
    applicationMenu.popup(window, label, x, y);
  }

  function handleFromWindow(
    channel: IpcChannel,
    handler: (window: BrowserWindow, ...args: unknown[]) => Promise<unknown>,
  ): void {
    ipcMain.handle(channel, (event, ...args) => {
      const window = BrowserWindow.fromWebContents(event.sender);
      if (!window) {
        throw new Error(`Rejected IPC call "${channel}" from an unknown sender`);
      }
      return handler(window, ...args);
    });
  }

  function handle(channel: IpcChannel, handler: (...args: unknown[]) => Promise<unknown>): void {
    handleFromWindow(channel, (_window, ...args) => handler(...args));
  }

  handle("recent-entries:list", () => recentEntries.list());
  handleFromWindow("dialog:open-folder", (window) => chooseAndShow(window, "folder"));
  handleFromWindow("dialog:open-file", (window) => chooseAndShow(window, "file"));
  handle("git:list-changed-files", listChangedFiles);
  handle("git:get-changed-file-tree", getChangedFileTree);
  handle("git:get-file-diff", getFileDiff);
  handle("git:get-full-file-diff", getFullFileDiff);
  handle("git:get-file-commits", getFileCommits);
  handle("git:get-commit-file-diff", getCommitFileDiff);
  handleFromWindow("project:watch", watchProject);
  handle("claude:get-account", () => claudeCli.getAccount());
  handle("claude:login", () => claudeCli.login());
  handle("claude:logout", () => claudeCli.logout());
  handle("claude:get-usage-limits", () => claudeCli.getUsageLimits());
  handleFromWindow("claude:submit-review", submitReview);
  handle("review:apply-suggestion", applySuggestion);
  handle("review:apply-file-edits", applyFileEdits);
  handle("review:save-pasted-image", (bytes, mimeType) => attachmentStore.savePastedImage(bytes, mimeType));
  handleFromWindow("review:choose-attachments", chooseAttachments);
  handle("app:get-version", async () => updateChecker.currentVersion);
  handle("updates:check", () => updateChecker.askToInstallNewerRelease());
  handle("settings:get", () => settingsStore.get());
  handle("settings:save", saveSettings);
  handleFromWindow("menu:popup", popupMenu);
  handleFromWindow("window:set-title-bar-colors", async (window, colors) =>
    projectWindows.setTitleBarColors(window, validateTitleBarColors(colors)),
  );
}
