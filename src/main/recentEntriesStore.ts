import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { addRecentEntry } from "../common/recentEntries";
import type { RecentEntry } from "../common/reviewerApi";

export class RecentEntriesStore {
  constructor(private readonly filePath: string) {}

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
    const updatedEntries = addRecentEntry(await this.list(), entry);
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(updatedEntries, null, 2));
  }
}
