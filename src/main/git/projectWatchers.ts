import { BrowserWindow } from "electron";
import { ProjectWatcher } from "./projectWatcher";

export class ProjectWatchers {
  private readonly watchersByWindow = new Map<BrowserWindow, ProjectWatcher>();

  watch(window: BrowserWindow, directory: string): void {
    this.watchersByWindow.get(window)?.close();
    const watcher = new ProjectWatcher(directory, () => window.webContents.send("project:changed"));
    this.watchersByWindow.set(window, watcher);
    window.once("closed", () => {
      watcher.close();
      this.watchersByWindow.delete(window);
    });
  }
}
