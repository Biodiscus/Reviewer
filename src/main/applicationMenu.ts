import { BrowserWindow, Menu, MenuItemConstructorOptions } from "electron";
import type { RecentEntry } from "../common/reviewerApi";
import { chooseAndRemember } from "./chooseEntry";
import type { RecentEntriesStore } from "./recentEntriesStore";

export class ApplicationMenu {
  constructor(
    private readonly window: BrowserWindow,
    private readonly recentEntries: RecentEntriesStore,
  ) {}

  async refresh(): Promise<void> {
    const recentEntries = await this.recentEntries.list();
    const menu = Menu.buildFromTemplate([
      this.createFileMenu(recentEntries),
      { role: "editMenu" },
      { role: "viewMenu" },
      { role: "windowMenu" },
    ]);
    Menu.setApplicationMenu(menu);
  }

  private createFileMenu(recentEntries: RecentEntry[]): MenuItemConstructorOptions {
    return {
      label: "File",
      submenu: [
        { label: "Open File…", click: () => this.chooseAndShow("file") },
        { label: "Open Folder…", click: () => this.chooseAndShow("folder") },
        {
          label: "Open Recent",
          enabled: recentEntries.length > 0,
          submenu: recentEntries.map((entry) => ({ label: entry.path, click: () => this.rememberAndShow(entry) })),
        },
        { type: "separator" },
        { role: "quit" },
      ],
    };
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
