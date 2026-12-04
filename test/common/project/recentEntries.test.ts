import assert from "node:assert/strict";
import { test } from "node:test";
import { addRecentEntry } from "../../../src/common/project/recentEntries";
import type { RecentEntry } from "../../../src/common/reviewerApi";

const folder = (path: string): RecentEntry => ({ path, kind: "folder" });

test("a new entry goes to the top of the list", () => {
  const entries = [folder("/a")];

  const result = addRecentEntry(entries, folder("/b"), 10);

  assert.deepEqual(result, [folder("/b"), folder("/a")]);
});

test("reopening an entry moves it to the top without duplicating it", () => {
  const entries = [folder("/a"), folder("/b")];

  const result = addRecentEntry(entries, folder("/b"), 10);

  assert.deepEqual(result, [folder("/b"), folder("/a")]);
});

test("the oldest entries are dropped when the list is full", () => {
  const fullList = Array.from({ length: 3 }, (_, index) => folder(`/old-${index}`));

  const result = addRecentEntry(fullList, folder("/new"), 3);

  assert.deepEqual(result, [folder("/new"), folder("/old-0"), folder("/old-1")]);
});
