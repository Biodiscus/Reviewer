import type { EditorHost } from "../../common/ipc/webviewMessages.js";
import type { ReviewPaneCommand } from "../../common/ipc/reviewPaneMessages.js";
import type { ClaudeStep, ReviewerApi } from "../../common/reviewerApi";
import { createWebviewChannel, type VsCodeApi } from "./webviewChannel.js";

export function createVscodeReviewerApi(vscodeApi: VsCodeApi, messageSource: EventTarget): ReviewerApi & EditorHost {
  const { invoke, listen } = createWebviewChannel(vscodeApi, messageSource);

  return {
    listRecentEntries: () => invoke("recent-entries:list"),
    openFolder: () => invoke("dialog:open-folder"),
    openFile: () => invoke("dialog:open-file"),
    listChangedFiles: (projectPath) => invoke("git:list-changed-files", projectPath),
    getChangedFileTree: (projectPath) => invoke("git:get-changed-file-tree", projectPath),
    getFileDiff: (projectPath, filePath) => invoke("git:get-file-diff", projectPath, filePath),
    getFullFileDiff: (projectPath, filePath) => invoke("git:get-full-file-diff", projectPath, filePath),
    getFileCommits: (projectPath, filePath) => invoke("git:get-file-commits", projectPath, filePath),
    getCommitFileDiff: (projectPath, filePath, commitId) =>
      invoke("git:get-commit-file-diff", projectPath, filePath, commitId),
    getSettings: () => invoke("settings:get"),
    saveSettings: (settings) => invoke("settings:save", settings),
    showMenu: (label, x, y) => invoke("menu:popup", label, x, y),
    setTitleBarColors: (colors) => invoke("window:set-title-bar-colors", colors),
    watchProject: (projectPath) => invoke("project:watch", projectPath),
    getClaudeAccount: () => invoke("claude:get-account"),
    loginToClaude: () => invoke("claude:login"),
    logoutOfClaude: () => invoke("claude:logout"),
    getClaudeUsageLimits: () => invoke("claude:get-usage-limits"),
    submitReview: (projectPath, prompt) => invoke("claude:submit-review", projectPath, prompt),
    applySuggestion: (projectPath, filePath, request) =>
      invoke("review:apply-suggestion", projectPath, filePath, request),
    applyFileEdits: (projectPath, edits) => invoke("review:apply-file-edits", projectPath, edits),
    deleteFiles: (projectPath, filePaths) => invoke("review:delete-files", projectPath, filePaths),
    savePastedImage: (bytes, mimeType) => invoke("review:save-pasted-image", bytes, mimeType),
    chooseAttachments: () => invoke("review:choose-attachments"),
    confirm: (message) => invoke("dialog:confirm", message),
    getAppVersion: () => invoke("app:get-version"),
    checkForUpdates: () => invoke("updates:check"),
    onShowSettings: (callback) => listen("menu:show-settings", () => callback()),
    onProjectChanged: (callback) => listen("project:changed", () => callback()),
    onSettingsChanged: (callback) => listen("settings:changed", () => callback()),
    onClaudeStep: (callback) => listen("claude:step", (step) => callback(step as ClaudeStep)),
    onFileOpened: (callback) => listen("editor:file-opened", (path) => callback(path as string)),
    openFileInEditor: (path) => invoke("editor:open-file", path),
    openFileView: (path) => invoke("editor:open-file-view", path),
    takePendingFile: () => invoke("editor:take-pending-file"),
    onReviewPaneCommand: (callback) =>
      listen("review-pane:command", (command) => callback(command as ReviewPaneCommand)),
    publishReviewPane: (snapshot) => invoke("review-pane:publish-state", snapshot),
  };
}
