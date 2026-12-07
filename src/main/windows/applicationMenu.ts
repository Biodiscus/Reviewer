import { BaseWindow, BrowserWindow, Menu, MenuItemConstructorOptions } from "electron";
import type { IpcChannel, Keymap, RecentEntry } from "../../common/reviewerApi";
import { chooseAndRemember } from "../ipc/chooseEntry";
import type { ProjectWindows } from "./projectWindows";
import type { RecentEntriesStore } from "../storage/recentEntriesStore";
import type { SettingsStore } from "../storage/settingsStore";

export class ApplicationMenu {
  constructor(
    private readonly recentEntries: RecentEntriesStore,
    private readonly settingsStore: SettingsStore,
    private readonly projectWindows: ProjectWindows,
  ) {}

  async refresh(): Promise<void> {
    const recentEntries = await this.recentEntries.list();
    const { keymap } = await this.settingsStore.get();
    const menu = Menu.buildFromTemplate([
      // On macOS the first menu is always the app menu, so File would be swallowed without it
      ...(process.platform === "darwin" ? [{ role: "appMenu" } as const] : []),
      this.createFileMenu(recentEntries, keymap),
      { role: "editMenu" },
      { role: "viewMenu" },
    ]);
    Menu.setApplicationMenu(menu);
  }

  popup(window: BrowserWindow, label: string, x: number, y: number): void {
    const topLevelItem = Menu.getApplicationMenu()?.items.find((item) => item.label === label);
    if (!topLevelItem?.submenu) {
      throw new Error(`No application menu named "${label}"`);
    }
    topLevelItem.submenu.popup({ window, x, y });
  }

  private createFileMenu(recentEntries: RecentEntry[], keymap: Keymap): MenuItemConstructorOptions {
    return {
      label: "File",
      submenu: [
        {
          label: "Open file…",
          accelerator: keymap.openFile,
          click: (_item, window) => this.chooseAndShow(requireBrowserWindow(window), "file"),
        },
        {
          label: "Open folder…",
          accelerator: keymap.openFolder,
          click: (_item, window) => this.chooseAndShow(requireBrowserWindow(window), "folder"),
        },
        {
          label: "Open recent",
          enabled: recentEntries.length > 0,
          submenu: [
            ...recentEntries.map((entry) => ({
              label: entry.path,
              click: (_item: unknown, window: BaseWindow | undefined) => this.rememberAndShow(requireBrowserWindow(window), entry),
            })),
            { type: "separator" },
            { label: "Reset recent", click: () => this.resetRecentEntries() },
          ],
        },
        { type: "separator" },
        { label: "Settings…", accelerator: keymap.showSettings, click: (_item, window) => this.showSettings(requireBrowserWindow(window)) },
        { type: "separator" },
        { role: "quit" },
      ],
    };
  }

  private showSettings(window: BrowserWindow): void {
    window.webContents.send("menu:show-settings" satisfies IpcChannel);
  }

  private async chooseAndShow(window: BrowserWindow, kind: RecentEntry["kind"]): Promise<void> {
    const entry = await chooseAndRemember(window, this.recentEntries, kind);
    if (entry) {
      await this.showAndRefresh(window, entry);
    }
  }

  private async resetRecentEntries(): Promise<void> {
    await this.recentEntries.clear();
    await this.refresh();
  }

  private async rememberAndShow(window: BrowserWindow, entry: RecentEntry): Promise<void> {
    await this.recentEntries.remember(entry);
    await this.showAndRefresh(window, entry);
  }

  private async showAndRefresh(window: BrowserWindow, entry: RecentEntry): Promise<void> {
    await this.projectWindows.show(entry, window);
    await this.refresh();
  }
}

function requireBrowserWindow(window: BaseWindow | undefined): BrowserWindow {
  if (!(window instanceof BrowserWindow)) {
    throw new Error("A menu action needs the window it was triggered from");
  }
  return window;
}
