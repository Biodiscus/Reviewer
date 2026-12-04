import { BrowserWindow, ipcMain } from "electron";
import path from "node:path";
import type { ChangedFile, IpcChannel, RecentEntry } from "../common/reviewerApi";
import type { ApplicationMenu } from "./applicationMenu";
import { chooseAndRemember } from "./chooseEntry";
import { GitRepository } from "./gitRepository";
import type { RecentEntriesStore } from "./recentEntriesStore";

export function registerIpcHandlers(
  window: BrowserWindow,
  recentEntries: RecentEntriesStore,
  applicationMenu: ApplicationMenu,
): void {
  async function chooseRememberAndRefreshMenu(kind: RecentEntry["kind"]): Promise<void> {
    await chooseAndRemember(window, recentEntries, kind);
    await applicationMenu.refresh();
  }

  async function listChangedFiles(projectPath: unknown): Promise<ChangedFile[]> {
    const entries = await recentEntries.list();
    const project = entries.find((entry) => entry.path === projectPath);
    if (!project) {
      throw new Error(`Rejected git request for a path that is not a recent entry: ${projectPath}`);
    }
    const directory = project.kind === "folder" ? project.path : path.dirname(project.path);
    return new GitRepository(directory).listChangedFiles();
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
}
