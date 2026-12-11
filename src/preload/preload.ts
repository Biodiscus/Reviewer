import { contextBridge, ipcRenderer } from "electron";
import type { ClaudeStep, IpcChannel, ReviewerApi } from "../common/reviewerApi";

function invoke<Result>(channel: IpcChannel, ...args: unknown[]): Promise<Result> {
  return ipcRenderer.invoke(channel, ...args);
}

const reviewerApi: ReviewerApi = {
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
  onShowSettings: (callback) => {
    ipcRenderer.on("menu:show-settings", () => callback());
  },
  onProjectChanged: (callback) => {
    // The project screen registers again each time it is shown, and only the latest one may react
    ipcRenderer.removeAllListeners("project:changed");
    ipcRenderer.on("project:changed", () => callback());
  },
  onSettingsChanged: (callback) => {
    ipcRenderer.removeAllListeners("settings:changed");
    ipcRenderer.on("settings:changed", () => callback());
  },
  onClaudeStep: (callback) => {
    ipcRenderer.removeAllListeners("claude:step");
    ipcRenderer.on("claude:step", (_event, step: ClaudeStep) => callback(step));
  },
};

contextBridge.exposeInMainWorld("reviewerApi", reviewerApi);
