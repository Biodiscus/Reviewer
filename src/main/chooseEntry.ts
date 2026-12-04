import { BrowserWindow, dialog } from "electron";
import type { RecentEntry } from "../common/reviewerApi";
import type { RecentEntriesStore } from "./recentEntriesStore";

export async function chooseAndRemember(
  window: BrowserWindow,
  recentEntries: RecentEntriesStore,
  kind: RecentEntry["kind"],
): Promise<boolean> {
  const dialogProperty = kind === "folder" ? "openDirectory" : "openFile";
  const choice = await dialog.showOpenDialog(window, { properties: [dialogProperty] });
  if (choice.canceled) {
    return false;
  }
  await recentEntries.remember({ path: choice.filePaths[0], kind });
  return true;
}
