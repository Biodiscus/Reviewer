// A file asked for before the webview has loaded is handed over when the webview asks for it
export class FileOpenQueue {
  private pendingPath: string | undefined;
  private isWebviewReady = false;

  constructor(private readonly sendToWebview: (projectPath: string) => void) {}

  open(projectPath: string): void {
    if (this.isWebviewReady) {
      this.sendToWebview(projectPath);
    } else {
      this.pendingPath = projectPath;
    }
  }

  takePending(): string | undefined {
    this.isWebviewReady = true;
    const projectPath = this.pendingPath;
    this.pendingPath = undefined;
    return projectPath;
  }
}
