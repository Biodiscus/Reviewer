import { contextBridge, ipcRenderer } from "electron";
import type { IpcChannel, ReviewerApi } from "../common/reviewerApi";

function invoke<Result>(channel: IpcChannel): Promise<Result> {
  return ipcRenderer.invoke(channel);
}

const reviewerApi: ReviewerApi = {
  listRecentEntries: () => invoke("recent-entries:list"),
  openFolder: () => invoke("dialog:open-folder"),
  openFile: () => invoke("dialog:open-file"),
};

contextBridge.exposeInMainWorld("reviewerApi", reviewerApi);
