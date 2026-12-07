import * as vscode from "vscode";
import { ReviewPaneRelay } from "./ipc/reviewPaneRelay";
import { CHANGED_FILES_VIEW_ID, ChangedFilesTree, OPEN_CHANGED_FILE_COMMAND } from "./tree/changedFilesTree";
import { openReviewerPanel } from "./webview/reviewerPanel";
import { REVIEW_PANE_VIEW_ID, ReviewPaneViewProvider } from "./webview/reviewPaneView";

export function activate(context: vscode.ExtensionContext): void {
  // The extension manifest lives in src/extension, the built renderer and styles.css in the repository root
  const projectRoot = vscode.Uri.joinPath(context.extensionUri, "..", "..");

  const reviewPaneRelay = new ReviewPaneRelay();
  const reviewPaneView = vscode.window.registerWebviewViewProvider(
    REVIEW_PANE_VIEW_ID,
    new ReviewPaneViewProvider(projectRoot, reviewPaneRelay),
  );

  function openReviewer(projectPath?: string): void {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      vscode.window.showErrorMessage("Open a folder before starting Reviewer.");
      return;
    }
    const projectDirectory = workspaceFolder.uri.fsPath;
    const storageDirectory = context.globalStorageUri.fsPath;
    openReviewerPanel({ projectRoot, projectDirectory, storageDirectory, reviewPaneRelay }, projectPath);
  }

  const openCommand = vscode.commands.registerCommand("reviewer.open", () => {
    openReviewer();
    vscode.commands.executeCommand("workbench.view.extension.reviewer-changes");
    vscode.commands.executeCommand("workbench.view.extension.reviewer");
  });
  const openChangedFileCommand = vscode.commands.registerCommand(OPEN_CHANGED_FILE_COMMAND, openReviewer);
  context.subscriptions.push(openCommand, openChangedFileCommand, reviewPaneView);

  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  if (workspaceFolder) {
    const changedFilesTree = new ChangedFilesTree(workspaceFolder.uri.fsPath);
    const changedFilesView = vscode.window.createTreeView(CHANGED_FILES_VIEW_ID, { treeDataProvider: changedFilesTree });
    context.subscriptions.push(changedFilesTree, changedFilesView);
  }
}
