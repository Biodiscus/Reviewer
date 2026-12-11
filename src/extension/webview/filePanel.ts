import path from "node:path";
import * as vscode from "vscode";
import type { MessageToWebview, WebviewRequest } from "../../common/ipc/webviewMessages";
import { confirmInEditor } from "../dialogs/confirmInEditor";
import { ReviewerHandlers } from "../ipc/reviewerHandlers";
import { readEditorSettings } from "../settings/editorSettings";
import type { ReviewerPanelOptions } from "./reviewerPanel";
import { buildWebviewHtml } from "./webviewHtml";

const openPanelsByFilePath = new Map<string, vscode.WebviewPanel>();

export function openFilePanel(options: ReviewerPanelOptions, filePath: string): void {
  const openPanel = openPanelsByFilePath.get(filePath);
  if (openPanel) {
    openPanel.reveal();
    return;
  }
  const panel = vscode.window.createWebviewPanel("reviewerFile", path.basename(filePath), vscode.ViewColumn.Active, {
    enableScripts: true,
    enableFindWidget: true,
    localResourceRoots: [options.projectRoot],
  });
  openPanelsByFilePath.set(filePath, panel);

  const sendToWebview = (message: MessageToWebview) => panel.webview.postMessage(message);
  const handlers = new ReviewerHandlers({
    claudeExecutable: path.join(options.projectRoot.fsPath, "bin", "claude.exe"),
    projectDirectory: options.projectDirectory,

    sendEvent: sendToWebview,
    reviewPaneRelay: options.reviewPaneRelay,
    openFileInEditor: async (absolutePath) => void (await vscode.window.showTextDocument(vscode.Uri.file(absolutePath))),
    openFileView: (otherFilePath) => openFilePanel(options, otherFilePath),
    takePendingFile: () => undefined,
    readSettings: readEditorSettings,
    confirm: confirmInEditor,
    showClaudeStatus: () => undefined,
  });
  const router = handlers.createRouter();
  panel.webview.onDidReceiveMessage(async (request: WebviewRequest) => sendToWebview(await router.handle(request)));
  panel.onDidDispose(() => {
    openPanelsByFilePath.delete(filePath);
    handlers.dispose();
  });

  const toWebviewUri = (...pathSegments: string[]): string =>
    panel.webview.asWebviewUri(vscode.Uri.joinPath(options.projectRoot, ...pathSegments)).toString();

  panel.webview.html = buildWebviewHtml({
    contentSecurityPolicySource: panel.webview.cspSource,
    scriptUri: toWebviewUri("dist", "renderer", "renderer", "vscodeFileIndex.js"),
    stylesheetUri: toWebviewUri("styles.css"),
    themeStylesheetUri: toWebviewUri("vscode-theme.css"),
    projectPath: options.projectDirectory,
    filePath,
  });
}
