export interface RecentEntry {
  path: string;
  kind: "folder" | "file";
}

export interface ReviewerApi {
  listRecentEntries(): Promise<RecentEntry[]>;
  openFolder(): Promise<void>;
  openFile(): Promise<void>;
}
