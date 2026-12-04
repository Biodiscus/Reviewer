import assert from "node:assert/strict";
import { test } from "node:test";
import { parseFileCommits } from "../../../src/common/git/fileCommits";

test("a commit keeps its full id, a short id and its message", () => {
  const output = "4df5751dd571f25a81a7f539528714269a120752 feat: move over the screens\n";

  const result = parseFileCommits(output);

  assert.deepEqual(result, [
    { id: "4df5751dd571f25a81a7f539528714269a120752", shortId: "4df5751", message: "feat: move over the screens" },
  ]);
});

test("commits stay in the order git lists them", () => {
  const output = "aaaaaaaaaaaaaaaa newest\nbbbbbbbbbbbbbbbb oldest\n";

  const result = parseFileCommits(output);

  assert.deepEqual(
    result.map((commit) => commit.message),
    ["newest", "oldest"],
  );
});

test("a file without commits has an empty list", () => {
  const result = parseFileCommits("");

  assert.deepEqual(result, []);
});
