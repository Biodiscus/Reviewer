import { contextBridge, ipcRenderer } from "electron";
import type { IpcChannel, ReviewerApi } from "../common/reviewerApi";

function invoke<Result>(channel: IpcChannel, ...args: unknown[]): Promise<Result> {
  return ipcRenderer.invoke(channel, ...args);
}

const reviewerApi: ReviewerApi = {
  listRecentEntries: () => invoke("recent-entries:list"),
  openFolder: () => invoke("dialog:open-folder"),
  openFile: () => invoke("dialog:open-file"),
  listChangedFiles: (projectPath) => invoke("git:list-changed-files", projectPath),
  getFileDiff: (projectPath, filePath) => invoke("git:get-file-diff", projectPath, filePath),
};

contextBridge.exposeInMainWorld("reviewerApi", reviewerApi);
