import { app, BrowserWindow } from "electron";
import path from "node:path";
import { ApplicationMenu } from "./applicationMenu";
import { applyTheme } from "./applyTheme";
import { registerIpcHandlers } from "./ipcHandlers";
import { RecentEntriesStore } from "./recentEntriesStore";
import { SettingsStore } from "./settingsStore";

function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1000,
    height: 700,
    icon: path.join(__dirname, "..", "..", "build", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "..", "preload", "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  window.loadFile(path.join(__dirname, "..", "..", "index.html"));
  return window;
}

app.whenReady().then(async () => {
  const settingsStore = new SettingsStore(path.join(app.getPath("userData"), "settings.json"));
  applyTheme(await settingsStore.get());
  const recentEntriesFile = path.join(app.getPath("userData"), "recent-entries.json");
  const recentEntries = new RecentEntriesStore(recentEntriesFile, settingsStore);
  const window = createWindow();
  const applicationMenu = new ApplicationMenu(window, recentEntries, settingsStore);
  window.webContents.on("did-finish-load", () => applicationMenu.refresh());
  registerIpcHandlers(window, recentEntries, applicationMenu, settingsStore);
});

app.on("window-all-closed", () => {
  app.quit();
});
