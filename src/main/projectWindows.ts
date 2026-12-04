import { BrowserWindow } from "electron";
import path from "node:path";
import type { RecentEntry, TitleBarColors } from "../common/reviewerApi";
import type { SettingsStore } from "./settingsStore";

const TOPBAR_HEIGHT = 40;
const TOPBAR_BORDER_WIDTH = 1;
const INDEX_FILE = path.join(__dirname, "..", "..", "index.html");

const TITLE_BAR_OVERLAY_HEIGHT = TOPBAR_HEIGHT - TOPBAR_BORDER_WIDTH;
const PERCENT = 100;

function toQuery(project?: RecentEntry): Record<string, string> {
  return project ? { path: project.path, kind: project.kind } : {};
}

export class ProjectWindows {
  constructor(private readonly settingsStore: SettingsStore) {}

  create(project?: RecentEntry): BrowserWindow {
    const window = new BrowserWindow({
      width: 1000,
      height: 700,
      titleBarStyle: "hidden",
      titleBarOverlay: { height: TITLE_BAR_OVERLAY_HEIGHT },
      icon: path.join(__dirname, "..", "..", "build", "icon.png"),
      webPreferences: {
        preload: path.join(__dirname, "..", "preload", "preload.js"),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    window.setMenuBarVisibility(false);
    window.webContents.on("did-finish-load", async () => {
      const { uiScalePercent } = await this.settingsStore.get();
      this.applyScale(window, uiScalePercent);
    });
    window.loadFile(INDEX_FILE, { query: toQuery(project) });
    return window;
  }

  applyScale(window: BrowserWindow, uiScalePercent: number): void {
    window.webContents.setZoomFactor(uiScalePercent / PERCENT);
    window.setTitleBarOverlay({ height: this.scaleTitleBarHeight(window) });
  }

  setTitleBarColors(window: BrowserWindow, colors: TitleBarColors): void {
    window.setTitleBarOverlay({ ...colors, height: this.scaleTitleBarHeight(window) });
  }

  // The native window buttons do not zoom with the page, so their height follows the scaled top bar
  private scaleTitleBarHeight(window: BrowserWindow): number {
    return Math.round(TITLE_BAR_OVERLAY_HEIGHT * window.webContents.getZoomFactor());
  }

  async show(project: RecentEntry, currentWindow: BrowserWindow): Promise<void> {
    const { openProjectsInNewWindow } = await this.settingsStore.get();
    if (openProjectsInNewWindow) {
      this.create(project);
      return;
    }
    await currentWindow.loadFile(INDEX_FILE, { query: toQuery(project) });
  }
}
