import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { addRecentEntry } from "../../common/project/recentEntries";
import type { RecentEntry } from "../../common/reviewerApi";
import type { SettingsStore } from "./settingsStore";

export class RecentEntriesStore {
  constructor(
    private readonly filePath: string,
    private readonly settingsStore: SettingsStore,
  ) {}

  async list(): Promise<RecentEntry[]> {
    try {
      return JSON.parse(await readFile(this.filePath, "utf8"));
    } catch (error) {
      const isFirstRun = (error as NodeJS.ErrnoException).code === "ENOENT";
      if (isFirstRun) {
        return [];
      }
      throw error;
    }
  }

  async remember(entry: RecentEntry): Promise<void> {
    const { recentListSize } = await this.settingsStore.get();
    const updatedEntries = addRecentEntry(await this.list(), entry, recentListSize);
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(updatedEntries, null, 2));
  }
}
