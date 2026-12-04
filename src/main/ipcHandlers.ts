import { BrowserWindow, ipcMain } from "electron";
import path from "node:path";
import { parseDiff } from "../common/diffLines";
import { buildFileTree } from "../common/fileTree";
import type { ChangedFile, DiffLine, FileTreeNode, IpcChannel, RecentEntry } from "../common/reviewerApi";
import { validateSettings } from "../common/settings";
import type { ApplicationMenu } from "./applicationMenu";
import { applyTheme } from "./applyTheme";
import { chooseAndRemember } from "./chooseEntry";
import { GitRepository } from "./gitRepository";
import type { RecentEntriesStore } from "./recentEntriesStore";
import type { SettingsStore } from "./settingsStore";

export function registerIpcHandlers(
  window: BrowserWindow,
  recentEntries: RecentEntriesStore,
  applicationMenu: ApplicationMenu,
  settingsStore: SettingsStore,
): void {
  async function chooseRememberAndRefreshMenu(kind: RecentEntry["kind"]): Promise<void> {
    await chooseAndRemember(window, recentEntries, kind);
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

  async function popupMenu(label: unknown, x: unknown, y: unknown): Promise<void> {
    if (typeof label !== "string" || typeof x !== "number" || typeof y !== "number") {
      throw new Error("Rejected menu popup with invalid arguments");
    }
    applicationMenu.popup(label, x, y);
  }

  function handle(channel: IpcChannel, handler: (...args: unknown[]) => Promise<unknown>): void {
    ipcMain.handle(channel, (event, ...args) => {
      if (event.sender !== window.webContents) {
        throw new Error(`Rejected IPC call "${channel}" from an unknown sender`);
      }
      return handler(...args);
    });
  }

  handle("recent-entries:list", () => recentEntries.list());
  handle("dialog:open-folder", () => chooseRememberAndRefreshMenu("folder"));
  handle("dialog:open-file", () => chooseRememberAndRefreshMenu("file"));
  handle("git:list-changed-files", listChangedFiles);
  handle("git:get-changed-file-tree", getChangedFileTree);
  handle("git:get-file-diff", getFileDiff);
  handle("settings:get", () => settingsStore.get());
  handle("settings:save", saveSettings);
  handle("menu:popup", popupMenu);
}
