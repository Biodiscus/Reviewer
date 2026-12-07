import { watch, type FSWatcher } from "node:fs";
import { isRelevantChange } from "../../common/git/watchedPaths";

const CHANGE_SETTLE_MILLISECONDS = 300;

export class ProjectWatcher {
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
