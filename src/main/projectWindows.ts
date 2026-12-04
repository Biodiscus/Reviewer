import { BrowserWindow } from "electron";
import path from "node:path";
import type { RecentEntry, TitleBarColors } from "../common/reviewerApi";
import type { SettingsStore } from "./settingsStore";

const TOPBAR_HEIGHT = 40;
const TOPBAR_BORDER_WIDTH = 1;
const INDEX_FILE = path.join(__dirname, "..", "..", "index.html");

const TITLE_BAR_OVERLAY_HEIGHT = TOPBAR_HEIGHT - TOPBAR_BORDER_WIDTH;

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
    window.loadFile(INDEX_FILE, { query: toQuery(project) });
    return window;
  }

  setTitleBarColors(window: BrowserWindow, colors: TitleBarColors): void {
    window.setTitleBarOverlay({ ...colors, height: TITLE_BAR_OVERLAY_HEIGHT });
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
