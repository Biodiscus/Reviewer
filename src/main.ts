import { app, BrowserWindow, dialog, ipcMain } from "electron";
import path from "node:path";
import { addRecentEntry } from "./recentEntries";
import { loadRecentEntries, saveRecentEntries } from "./recentStore";
import type { RecentEntry } from "./reviewerApi";

function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  window.loadFile(path.join(__dirname, "..", "index.html"));
  return window;
}

function registerIpcHandlers(window: BrowserWindow): void {
  const recentEntriesFile = path.join(app.getPath("userData"), "recent-entries.json");

  async function chooseAndRemember(kind: RecentEntry["kind"]): Promise<void> {
    const dialogProperty = kind === "folder" ? "openDirectory" : "openFile";
    const choice = await dialog.showOpenDialog(window, { properties: [dialogProperty] });
    if (choice.canceled) {
      return;
    }
    const recentEntries = await loadRecentEntries(recentEntriesFile);
    const newEntry: RecentEntry = { path: choice.filePaths[0], kind };
    await saveRecentEntries(recentEntriesFile, addRecentEntry(recentEntries, newEntry));
  }

  ipcMain.handle("recent-entries:list", () => loadRecentEntries(recentEntriesFile));
  ipcMain.handle("dialog:open-folder", () => chooseAndRemember("folder"));
  ipcMain.handle("dialog:open-file", () => chooseAndRemember("file"));
}

app.whenReady().then(() => {
  registerIpcHandlers(createWindow());
});

app.on("window-all-closed", () => {
  app.quit();
});
