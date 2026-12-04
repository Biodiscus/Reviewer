import assert from "node:assert/strict";
import { test } from "node:test";
import { addRecentEntry } from "./recentEntries";
import type { RecentEntry } from "./reviewerApi";

const folder = (path: string): RecentEntry => ({ path, kind: "folder" });

test("a new entry goes to the top of the list", () => {
  const entries = [folder("/a")];

  const result = addRecentEntry(entries, folder("/b"));

  assert.deepEqual(result, [folder("/b"), folder("/a")]);
});

test("reopening an entry moves it to the top without duplicating it", () => {
  const entries = [folder("/a"), folder("/b")];

  const result = addRecentEntry(entries, folder("/b"));

  assert.deepEqual(result, [folder("/b"), folder("/a")]);
});

test("the oldest entry is dropped when the list is full", () => {
  const fullList = Array.from({ length: 10 }, (_, index) => folder(`/old-${index}`));

  const result = addRecentEntry(fullList, folder("/new"));

  assert.equal(result.length, 10);
  assert.equal(result[0].path, "/new");
  assert.equal(result.at(-1)?.path, "/old-8");
});
