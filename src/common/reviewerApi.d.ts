import type { FileEdit } from "./review/fileEdits";
import type { SuggestionRequest } from "./review/suggestion";

export interface RecentEntry {
  path: string;
  kind: "folder" | "file";
}

export interface ChangedFile {
  path: string;
  status: string;
}

export type FileTreeNode =
  | { kind: "folder"; name: string; children: FileTreeNode[] }
  | { kind: "file"; name: string; changedFile: ChangedFile };

export interface FileCommit {
  id: string;
  shortId: string;
  message: string;
}

export type DiffLineKind = "header" | "hunk" | "added" | "removed" | "context";

export interface DiffLine {
  kind: DiffLineKind;
  text: string;
  oldLineNumber?: number;
  newLineNumber?: number;
}

export type Theme = "system" | "light" | "dark";

export type Accent = "green" | "blue" | "purple" | "orange";

export type KeymapAction =
  | "openFile"
  | "openFolder"
  | "showSettings"
  | "nextFile"
  | "previousFile"
  | "closeSettings"
  | "undo"
  | "redo"
  | "sendReview"
  | "applySuggestion"
  | "rejectSuggestion"
  | "zoomIn"
  | "zoomOut"
  | "resetZoom"
  | "find";

export type Keymap = Record<KeymapAction, string>;

export type ClaudeEffort = "low" | "medium" | "high" | "xhigh" | "max";

export interface Settings {
  theme: Theme;
  accent: Accent;
  uiScalePercent: number;
  diffFontSize: number;
  tabSize: number;
  diffFontFamily: string;
  showOnlyMonospaceFonts: boolean;
  showFontLigatures: boolean;
  showContextLines: boolean;
  markViewedOnScroll: boolean;
  hiddenFilePatterns: string[];
  openProjectsInNewWindow: boolean;
  recentListSize: number;
  checkForUpdatesOnStartup: boolean;
  gravatarEmail: string;
  claudeModel: string;
  claudeEffort: ClaudeEffort;
  autoSendReview: boolean;
  autoSendDelaySeconds: number;
  keymap: Keymap;
}

export interface TitleBarColors {
  color: string;
  symbolColor: string;
}

export interface ClaudeAccount {
  isLoggedIn: boolean;
  email?: string;
}

export interface ClaudeUsageLimit {
  name: string;
  percentageUsed: number;
  resetsAt?: string;
}

export interface Attachment {
  name: string;
  path: string;
}

export interface ReviewReply {
  threadNumber: number;
  text: string;
}

export type ClaudeStepKind = "text" | "thinking" | "tool" | "toolResult";

export interface ClaudeStep {
  kind: ClaudeStepKind;
  text: string;
}

export interface UpdateCheckResult {
  latestVersion: string;
  isNewerVersionAvailable: boolean;
}

export interface ReviewerApi {
  listRecentEntries(): Promise<RecentEntry[]>;
  openFolder(): Promise<void>;
  openFile(): Promise<void>;
  listChangedFiles(projectPath: string): Promise<ChangedFile[]>;
  getChangedFileTree(projectPath: string): Promise<FileTreeNode[]>;
  getFileDiff(projectPath: string, filePath: string): Promise<DiffLine[]>;
  getFullFileDiff(projectPath: string, filePath: string): Promise<DiffLine[]>;
  getFileCommits(projectPath: string, filePath: string): Promise<FileCommit[]>;
  getCommitFileDiff(projectPath: string, filePath: string, commitId: string): Promise<DiffLine[]>;
  getSettings(): Promise<Settings>;
  saveSettings(settings: Settings): Promise<void>;
  showMenu(label: string, x: number, y: number): Promise<void>;
  setTitleBarColors(colors: TitleBarColors): Promise<void>;
  watchProject(projectPath: string): Promise<void>;
  getClaudeAccount(): Promise<ClaudeAccount>;
  loginToClaude(): Promise<ClaudeAccount>;
  logoutOfClaude(): Promise<ClaudeAccount>;
  getClaudeUsageLimits(): Promise<ClaudeUsageLimit[]>;
  submitReview(projectPath: string, prompt: string): Promise<ReviewReply[]>;
  applySuggestion(projectPath: string, filePath: string, request: SuggestionRequest): Promise<void>;
  applyFileEdits(projectPath: string, edits: FileEdit[]): Promise<void>;
  deleteFiles(projectPath: string, filePaths: string[]): Promise<void>;
  savePastedImage(bytes: Uint8Array, mimeType: string): Promise<string>;
  chooseAttachments(): Promise<Attachment[]>;
  confirm(message: string): Promise<boolean>;
  getAppVersion(): Promise<string>;
  checkForUpdates(): Promise<UpdateCheckResult>;
  onShowSettings(callback: () => void): void;
  onProjectChanged(callback: () => void): void;
  onSettingsChanged(callback: () => void): void;
  onClaudeStep(callback: (step: ClaudeStep) => void): void;
}

export type IpcChannel =
  | "recent-entries:list"
  | "dialog:open-folder"
  | "dialog:open-file"
  | "dialog:confirm"
  | "git:list-changed-files"
  | "git:get-changed-file-tree"
  | "git:get-file-diff"
  | "git:get-full-file-diff"
  | "git:get-file-commits"
  | "git:get-commit-file-diff"
  | "settings:get"
  | "settings:save"
  | "menu:popup"
  | "window:set-title-bar-colors"
  | "project:watch"
  | "claude:get-account"
  | "claude:login"
  | "claude:logout"
  | "claude:get-usage-limits"
  | "claude:submit-review"
  | "review:apply-suggestion"
  | "review:apply-file-edits"
  | "review:delete-files"
  | "review:save-pasted-image"
  | "review:choose-attachments"
  | "app:get-version"
  | "updates:check"
  | "menu:show-settings"
  | "project:changed"
  | "settings:changed"
  | "claude:step"
  | "editor:file-opened"
  | "editor:open-file"
  | "editor:open-file-view"
  | "editor:take-pending-file"
  | "review-pane:publish-state"
  | "review-pane:get-state"
  | "review-pane:run-command"
  | "review-pane:state-changed"
  | "review-pane:command";
