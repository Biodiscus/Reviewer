export interface RecentEntry {
  path: string;
  kind: "folder" | "file";
}

export interface ChangedFile {
  path: string;
  status: string;
}

export interface ReviewerApi {
  listRecentEntries(): Promise<RecentEntry[]>;
  openFolder(): Promise<void>;
  openFile(): Promise<void>;
  listChangedFiles(projectPath: string): Promise<ChangedFile[]>;
  getFileDiff(projectPath: string, filePath: string): Promise<string>;
}

export type IpcChannel =
  | "recent-entries:list"
  | "dialog:open-folder"
  | "dialog:open-file"
  | "git:list-changed-files"
  | "git:get-file-diff";
