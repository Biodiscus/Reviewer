import { BrowserWindow, dialog } from "electron";
import type { RecentEntry } from "../../common/reviewerApi";
import type { RecentEntriesStore } from "../storage/recentEntriesStore";

export async function chooseAndRemember(
  window: BrowserWindow,
  recentEntries: RecentEntriesStore,
  kind: RecentEntry["kind"],
): Promise<RecentEntry | undefined> {
  const dialogProperty = kind === "folder" ? "openDirectory" : "openFile";
  const choice = await dialog.showOpenDialog(window, { properties: [dialogProperty] });
  if (choice.canceled) {
    return undefined;
  }
  const entry: RecentEntry = { path: choice.filePaths[0], kind };
  await recentEntries.remember(entry);
  return entry;
}
