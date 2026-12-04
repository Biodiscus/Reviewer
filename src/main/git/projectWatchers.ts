import { BrowserWindow } from "electron";
import { watch, type FSWatcher } from "node:fs";
import { isRelevantChange } from "../../common/git/watchedPaths";

const CHANGE_SETTLE_MILLISECONDS = 300;

class ProjectWatcher {
  private readonly watcher: FSWatcher;
  private settleTimer: NodeJS.Timeout | undefined;

  constructor(directory: string, private readonly onChange: () => void) {
    this.watcher = watch(directory, { recursive: true }, (_event, changedPath) => {
      if (changedPath === null || isRelevantChange(changedPath)) {
        this.scheduleChange();
      }
    });
  }

  close(): void {
    clearTimeout(this.settleTimer);
    this.watcher.close();
  }

  private scheduleChange(): void {
    clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(this.onChange, CHANGE_SETTLE_MILLISECONDS);
  }
}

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
