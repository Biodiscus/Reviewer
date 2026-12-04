import { app, BrowserWindow } from "electron";
import path from "node:path";
import { ApplicationMenu } from "./applicationMenu";
import { registerIpcHandlers } from "./ipcHandlers";
import { RecentEntriesStore } from "./recentEntriesStore";

function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, "..", "preload", "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  window.loadFile(path.join(__dirname, "..", "..", "index.html"));
  return window;
}

app.whenReady().then(() => {
  const recentEntriesFile = path.join(app.getPath("userData"), "recent-entries.json");
  const recentEntries = new RecentEntriesStore(recentEntriesFile);
  const window = createWindow();
  const applicationMenu = new ApplicationMenu(window, recentEntries);
  window.webContents.on("did-finish-load", () => applicationMenu.refresh());
  registerIpcHandlers(window, recentEntries, applicationMenu);
});

app.on("window-all-closed", () => {
  app.quit();
});
