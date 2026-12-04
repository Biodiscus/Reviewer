import { BrowserWindow, dialog, ipcMain } from "electron";
import type { IpcChannel, RecentEntry } from "../common/reviewerApi";
import type { RecentEntriesStore } from "./recentEntriesStore";

export function registerIpcHandlers(window: BrowserWindow, recentEntries: RecentEntriesStore): void {
  async function chooseAndRemember(kind: RecentEntry["kind"]): Promise<void> {
    const dialogProperty = kind === "folder" ? "openDirectory" : "openFile";
    const choice = await dialog.showOpenDialog(window, { properties: [dialogProperty] });
    if (choice.canceled) {
      return;
    }
    await recentEntries.remember({ path: choice.filePaths[0], kind });
  }

  function handle(channel: IpcChannel, handler: () => Promise<unknown>): void {
    ipcMain.handle(channel, (event) => {
      if (event.sender !== window.webContents) {
        throw new Error(`Rejected IPC call "${channel}" from an unknown sender`);
      }
      return handler();
    });
  }

  handle("recent-entries:list", () => recentEntries.list());
  handle("dialog:open-folder", () => chooseAndRemember("folder"));
  handle("dialog:open-file", () => chooseAndRemember("file"));
}
