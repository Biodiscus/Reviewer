import type { RecentEntry } from "./reviewerApi";

const MAX_RECENT_ENTRIES = 10;

export function addRecentEntry(entries: RecentEntry[], newEntry: RecentEntry): RecentEntry[] {
  const otherEntries = entries.filter((entry) => entry.path !== newEntry.path);
  return [newEntry, ...otherEntries].slice(0, MAX_RECENT_ENTRIES);
}
