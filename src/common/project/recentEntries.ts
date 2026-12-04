import type { RecentEntry } from "../reviewerApi";

export function addRecentEntry(entries: RecentEntry[], newEntry: RecentEntry, maxEntries: number): RecentEntry[] {
  const otherEntries = entries.filter((entry) => entry.path !== newEntry.path);
  return [newEntry, ...otherEntries].slice(0, maxEntries);
}
