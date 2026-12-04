import { BrowserWindow, ipcMain } from "electron";
import path from "node:path";
import { parseDiff } from "../common/diffLines";
import { buildFileTree } from "../common/fileTree";
import type { ChangedFile, DiffLine, FileTreeNode, IpcChannel, RecentEntry } from "../common/reviewerApi";
import { validateSettings } from "../common/settings";
import { validateTitleBarColors } from "../common/titleBarColors";
import type { ApplicationMenu } from "./applicationMenu";
import { applyTheme } from "./applyTheme";
import { chooseAndRemember } from "./chooseEntry";
import { GitRepository } from "./gitRepository";
import type { ProjectWindows } from "./projectWindows";
import type { RecentEntriesStore } from "./recentEntriesStore";
import type { SettingsStore } from "./settingsStore";

export function registerIpcHandlers(
  recentEntries: RecentEntriesStore,
  applicationMenu: ApplicationMenu,
  settingsStore: SettingsStore,
  projectWindows: ProjectWindows,
): void {
  async function chooseAndShow(window: BrowserWindow, kind: RecentEntry["kind"]): Promise<void> {
    const entry = await chooseAndRemember(window, recentEntries, kind);
    if (entry) {
      await projectWindows.show(entry, window);
    }
    await applicationMenu.refresh();
  }

  async function openGitRepository(projectPath: unknown): Promise<GitRepository> {
    const entries = await recentEntries.list();
    const project = entries.find((entry) => entry.path === projectPath);
    if (!project) {
      throw new Error(`Rejected git request for a path that is not a recent entry: ${projectPath}`);
    }
    const directory = project.kind === "folder" ? project.path : path.dirname(project.path);
    return new GitRepository(directory);
  }

  async function listChangedFiles(projectPath: unknown): Promise<ChangedFile[]> {
    const repository = await openGitRepository(projectPath);
    return repository.listChangedFiles();
  }

  async function getChangedFileTree(projectPath: unknown): Promise<FileTreeNode[]> {
    return buildFileTree(await listChangedFiles(projectPath));
  }

  async function getFileDiff(projectPath: unknown, filePath: unknown): Promise<DiffLine[]> {
    const repository = await openGitRepository(projectPath);
    const changedFiles = await repository.listChangedFiles();
    const changedFile = changedFiles.find((candidate) => candidate.path === filePath);
    if (!changedFile) {
      throw new Error(`Rejected diff request for a file that is not changed: ${filePath}`);
    }
    return parseDiff(await repository.getFileDiff(changedFile));
  }

  async function saveSettings(settings: unknown): Promise<void> {
    const validSettings = validateSettings(settings);
    await settingsStore.save(validSettings);
    applyTheme(validSettings);
    await applicationMenu.refresh();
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
  handle("settings:get", () => settingsStore.get());
  handle("settings:save", saveSettings);
  handleFromWindow("menu:popup", popupMenu);
  handleFromWindow("window:set-title-bar-colors", async (window, colors) =>
    projectWindows.setTitleBarColors(window, validateTitleBarColors(colors)),
  );
}
