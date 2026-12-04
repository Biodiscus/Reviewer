import { app, BrowserWindow, nativeTheme } from "electron";
import path from "node:path";
import { ApplicationMenu } from "./applicationMenu";
import { applyTheme } from "./applyTheme";
import { registerIpcHandlers } from "./ipcHandlers";
import { RecentEntriesStore } from "./recentEntriesStore";
import { SettingsStore } from "./settingsStore";

const TOPBAR_HEIGHT = 40;

function getTitleBarOverlay(): Electron.TitleBarOverlayOptions {
  const isDark = nativeTheme.shouldUseDarkColors;
  return {
    color: isDark ? "#252526" : "#f6f8fa",
    symbolColor: isDark ? "#d4d4d4" : "#1f2328",
    height: TOPBAR_HEIGHT,
  };
}

function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1000,
    height: 700,
    titleBarStyle: "hidden",
    titleBarOverlay: getTitleBarOverlay(),
    icon: path.join(__dirname, "..", "..", "build", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "..", "preload", "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  window.setMenuBarVisibility(false);
  nativeTheme.on("updated", () => window.setTitleBarOverlay(getTitleBarOverlay()));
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
