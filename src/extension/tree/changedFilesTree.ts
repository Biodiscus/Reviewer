import path from "node:path";
import * as vscode from "vscode";
import { buildFileTree } from "../../common/files/fileTree";
import type { FileTreeNode } from "../../common/reviewerApi";
import { GitRepository } from "../../main/git/gitRepository";
import { createHiddenFileMatcher } from "../../common/files/hiddenFiles";
import { onHiddenFilePatternsChanged, readHiddenFilePatterns } from "../settings/hiddenFilePatterns";
import { WorkspaceWatcher } from "../watching/workspaceWatcher";

export const CHANGED_FILES_VIEW_ID = "reviewer.changedFiles";
export const OPEN_CHANGED_FILE_COMMAND = "reviewer.openChangedFile";

export class ChangedFilesTree implements vscode.TreeDataProvider<FileTreeNode>, vscode.Disposable {
  private readonly changeEmitter = new vscode.EventEmitter<void>();
  private readonly projectWatcher: WorkspaceWatcher;
  private readonly settingsListener = onHiddenFilePatternsChanged(() => this.changeEmitter.fire());
  readonly onDidChangeTreeData = this.changeEmitter.event;

  constructor(private readonly projectDirectory: string) {
    this.projectWatcher = new WorkspaceWatcher(projectDirectory, () => this.changeEmitter.fire());
  }

  async getChildren(node?: FileTreeNode): Promise<FileTreeNode[]> {
    if (node) {
      return node.kind === "folder" ? node.children : [];
    }
    const changedFiles = await new GitRepository(this.projectDirectory).listChangedFiles();
    const isHidden = createHiddenFileMatcher(readHiddenFilePatterns());
    return buildFileTree(changedFiles.filter((changedFile) => !isHidden(changedFile.path)));
  }

  getTreeItem(node: FileTreeNode): vscode.TreeItem {
    if (node.kind === "folder") {
      const folderItem = new vscode.TreeItem(node.name, vscode.TreeItemCollapsibleState.Expanded);
      folderItem.iconPath = vscode.ThemeIcon.Folder;
      return folderItem;
    }
    const fileItem = new vscode.TreeItem(node.name);
    // The resource URI gives the file its icon and the git colour of its change
    fileItem.resourceUri = vscode.Uri.file(path.join(this.projectDirectory, node.changedFile.path));
    fileItem.command = { command: OPEN_CHANGED_FILE_COMMAND, title: "Open in Reviewer", arguments: [node.changedFile.path] };
    return fileItem;
  }

  dispose(): void {
    this.projectWatcher.close();
    this.settingsListener.dispose();
    this.changeEmitter.dispose();
  }
}
