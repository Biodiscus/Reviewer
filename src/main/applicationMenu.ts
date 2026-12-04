import { BrowserWindow, Menu, MenuItemConstructorOptions } from "electron";
import type { IpcChannel, Keymap, RecentEntry } from "../common/reviewerApi";
import { chooseAndRemember } from "./chooseEntry";
import type { RecentEntriesStore } from "./recentEntriesStore";
import type { SettingsStore } from "./settingsStore";

export class ApplicationMenu {
  constructor(
    private readonly window: BrowserWindow,
    private readonly recentEntries: RecentEntriesStore,
    private readonly settingsStore: SettingsStore,
  ) {}

  async refresh(): Promise<void> {
    const recentEntries = await this.recentEntries.list();
    const { keymap } = await this.settingsStore.get();
    const menu = Menu.buildFromTemplate([
      this.createFileMenu(recentEntries, keymap),
      { role: "editMenu" },
      { role: "viewMenu" },
    ]);
    Menu.setApplicationMenu(menu);
  }

  popup(label: string, x: number, y: number): void {
    const topLevelItem = Menu.getApplicationMenu()?.items.find((item) => item.label === label);
    if (!topLevelItem?.submenu) {
      throw new Error(`No application menu named "${label}"`);
    }
    topLevelItem.submenu.popup({ window: this.window, x, y });
  }

  private createFileMenu(recentEntries: RecentEntry[], keymap: Keymap): MenuItemConstructorOptions {
    return {
      label: "File",
      submenu: [
        { label: "Open File…", accelerator: keymap.openFile, click: () => this.chooseAndShow("file") },
        { label: "Open Folder…", accelerator: keymap.openFolder, click: () => this.chooseAndShow("folder") },
        {
          label: "Open Recent",
          enabled: recentEntries.length > 0,
          submenu: recentEntries.map((entry) => ({ label: entry.path, click: () => this.rememberAndShow(entry) })),
        },
        { type: "separator" },
        { label: "Settings…", accelerator: keymap.showSettings, click: () => this.showSettings() },
        { type: "separator" },
        { role: "quit" },
      ],
    };
  }

  private showSettings(): void {
    this.window.webContents.send("menu:show-settings" satisfies IpcChannel);
  }

  private async chooseAndShow(kind: RecentEntry["kind"]): Promise<void> {
    const isChosen = await chooseAndRemember(this.window, this.recentEntries, kind);
    if (isChosen) {
      this.window.reload();
    }
  }

  private async rememberAndShow(entry: RecentEntry): Promise<void> {
    await this.recentEntries.remember(entry);
    this.window.reload();
  }
}
