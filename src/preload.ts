import { contextBridge, ipcRenderer } from "electron";
import type { ReviewerApi } from "./reviewerApi";

const reviewerApi: ReviewerApi = {
  listRecentEntries: () => ipcRenderer.invoke("recent-entries:list"),
  openFolder: () => ipcRenderer.invoke("dialog:open-folder"),
  openFile: () => ipcRenderer.invoke("dialog:open-file"),
};

contextBridge.exposeInMainWorld("reviewerApi", reviewerApi);
