import path from "node:path";
import * as vscode from "vscode";
import type { ReviewPaneCommand } from "../../common/ipc/reviewPaneMessages";
import type { MessageToWebview, WebviewRequest } from "../../common/ipc/webviewMessages";
import { FileOpenQueue } from "../ipc/fileOpenQueue";
import type { ReviewPaneRelay } from "../ipc/reviewPaneRelay";
import { describePanelTitle } from "../../common/review/panelTitle";
import { confirmInEditor } from "../dialogs/confirmInEditor";
import { ReviewerHandlers } from "../ipc/reviewerHandlers";
import { onEditorSettingsChanged, readEditorSettings } from "../settings/editorSettings";
import { openFilePanel } from "./filePanel";
import { buildWebviewHtml } from "./webviewHtml";

export interface ReviewerPanelOptions {
  projectRoot: vscode.Uri;
  projectDirectory: string;
  reviewPaneRelay: ReviewPaneRelay;
}

interface OpenReviewerPanel {
  show(projectPath: string | undefined): void;
}

let openPanel: OpenReviewerPanel | undefined;

export function openReviewerPanel(options: ReviewerPanelOptions, projectPath?: string): void {
  if (openPanel) {
    openPanel.show(projectPath);
    return;
  }
  const panel = vscode.window.createWebviewPanel("reviewer", "Reviewer", vscode.ViewColumn.Beside, {
    enableScripts: true,
    enableFindWidget: true,
    // Without it the panel is rebuilt, and the review lost, whenever a file opens in its editor group
    retainContextWhenHidden: true,
    localResourceRoots: [options.projectRoot],
  });

  const sendToWebview = (message: MessageToWebview) => panel.webview.postMessage(message);
  const fileOpenQueue = new FileOpenQueue((openedPath) => {
    sendToWebview({ event: "editor:file-opened", payload: openedPath });
  });
  if (projectPath) {
    fileOpenQueue.open(projectPath);
  }
  const handlers = new ReviewerHandlers({
    claudeExecutable: path.join(options.projectRoot.fsPath, "bin", "claude.exe"),
    projectDirectory: options.projectDirectory,

    sendEvent: sendToWebview,
    reviewPaneRelay: options.reviewPaneRelay,
    openFileInEditor: async (absolutePath) => void (await vscode.window.showTextDocument(vscode.Uri.file(absolutePath))),
    openFileView: (filePath) => openFilePanel(options, filePath),
    takePendingFile: () => fileOpenQueue.takePending(),
    readSettings: readEditorSettings,
    confirm: confirmInEditor,
    showClaudeStatus: (status) => (panel.title = describePanelTitle(status)),
  });
  const settingsListener = onEditorSettingsChanged(() => sendToWebview({ event: "settings:changed" }));
  const router = handlers.createRouter();
  panel.webview.onDidReceiveMessage(async (request: WebviewRequest) => sendToWebview(await router.handle(request)));
  const runCommand = (command: ReviewPaneCommand) => {
    if (command.kind === "show" || command.kind === "edit") {
      panel.reveal();
    }
    sendToWebview({ event: "review-pane:command", payload: command });
  };
  options.reviewPaneRelay.connectPanel(runCommand);
  openPanel = {
    show: (openedPath) => {
      panel.reveal(undefined, true);
      if (openedPath) {
        fileOpenQueue.open(openedPath);
      }
    },
  };
  panel.onDidDispose(() => {
    openPanel = undefined;
    options.reviewPaneRelay.disconnectPanel(runCommand);
    settingsListener.dispose();
    handlers.dispose();
  });

  const toWebviewUri = (...pathSegments: string[]): string =>
    panel.webview.asWebviewUri(vscode.Uri.joinPath(options.projectRoot, ...pathSegments)).toString();

  panel.webview.html = buildWebviewHtml({
    contentSecurityPolicySource: panel.webview.cspSource,
    scriptUri: toWebviewUri("dist", "renderer", "renderer", "vscodeIndex.js"),
    stylesheetUri: toWebviewUri("styles.css"),
    themeStylesheetUri: toWebviewUri("vscode-theme.css"),
    projectPath: options.projectDirectory,
  });
}
