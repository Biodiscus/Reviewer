import * as vscode from "vscode";
import type { ReviewPaneCommand } from "../../common/ipc/reviewPaneMessages";
import type { MessageToWebview, WebviewRequest } from "../../common/ipc/webviewMessages";
import { RequestRouter } from "../ipc/requestRouter";
import type { ReviewPaneRelay } from "../ipc/reviewPaneRelay";
import { buildWebviewHtml } from "./webviewHtml";

export const REVIEW_PANE_VIEW_ID = "reviewer.reviewPane";

export class ReviewPaneViewProvider implements vscode.WebviewViewProvider {
  constructor(
    private readonly projectRoot: vscode.Uri,
    private readonly relay: ReviewPaneRelay,
  ) {}

  resolveWebviewView(view: vscode.WebviewView): void {
    const { webview } = view;
    webview.options = { enableScripts: true, localResourceRoots: [this.projectRoot] };

    const sendToWebview = (message: MessageToWebview) => webview.postMessage(message);
    const router = new RequestRouter({
      "review-pane:get-state": async () => this.relay.getSnapshot(),
      "review-pane:run-command": async (command) => this.relay.runCommand(command as ReviewPaneCommand),
    });
    webview.onDidReceiveMessage(async (request: WebviewRequest) => sendToWebview(await router.handle(request)));
    this.relay.connectPane((snapshot) => sendToWebview({ event: "review-pane:state-changed", payload: snapshot }));
    view.onDidDispose(() => this.relay.disconnectPane());

    const toWebviewUri = (...pathSegments: string[]): string =>
      webview.asWebviewUri(vscode.Uri.joinPath(this.projectRoot, ...pathSegments)).toString();
    webview.html = buildWebviewHtml({
      contentSecurityPolicySource: webview.cspSource,
      scriptUri: toWebviewUri("dist", "renderer", "renderer", "vscodeReviewPaneIndex.js"),
      stylesheetUri: toWebviewUri("styles.css"),
      themeStylesheetUri: toWebviewUri("vscode-theme.css"),
    });
  }
}
