import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { RecentEntry } from "./reviewerApi";

export async function loadRecentEntries(filePath: string): Promise<RecentEntry[]> {
  try {
    return JSON.parse(await readFile(filePath, "utf8"));
  } catch (error) {
    const isFirstRun = (error as NodeJS.ErrnoException).code === "ENOENT";
    if (isFirstRun) {
      return [];
    }
    throw error;
  }
}

export async function saveRecentEntries(filePath: string, entries: RecentEntry[]): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(entries, null, 2));
}
