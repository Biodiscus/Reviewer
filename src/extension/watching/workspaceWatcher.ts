import path from "node:path";
import * as vscode from "vscode";
import { isRelevantChange } from "../../common/git/watchedPaths";

const CHANGE_SETTLE_MILLISECONDS = 300;

// Uses VS Code's own file watching: Node's recursive fs.watch does not report changes reliably on macOS
export class WorkspaceWatcher {
  private readonly watcher: vscode.FileSystemWatcher;
  private readonly fallbackListeners: vscode.Disposable[];
  private settleTimer: NodeJS.Timeout | undefined;

  constructor(private readonly directory: string, private readonly onChange: () => void) {
    this.watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(directory, "**"));
    this.watcher.onDidCreate((uri) => this.handleChange(uri));
    this.watcher.onDidChange((uri) => this.handleChange(uri));
    this.watcher.onDidDelete((uri) => this.handleChange(uri));
    // Fallbacks for when the file watcher misses events (seen on macOS): refresh on save and when the window regains focus
    this.fallbackListeners = [
      vscode.workspace.onDidSaveTextDocument((document) => this.handleChange(document.uri)),
      vscode.window.onDidChangeWindowState((state) => state.focused && this.scheduleChange()),
    ];
  }

  close(): void {
    clearTimeout(this.settleTimer);
    this.watcher.dispose();
    this.fallbackListeners.forEach((listener) => listener.dispose());
  }

  private handleChange(uri: vscode.Uri): void {
    if (isRelevantChange(path.relative(this.directory, uri.fsPath))) {
      this.scheduleChange();
    }
  }

  private scheduleChange(): void {
    clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(this.onChange, CHANGE_SETTLE_MILLISECONDS);
  }
}
