import assert from "node:assert/strict";
import { test } from "node:test";
import { buildGravatarUrl } from "../../../src/common/settings/gravatar";

const EXAMPLE_EMAIL_HASH = "973dfe463ec85785f5f95af5ba3906eedb2d931c24e69824a89ea65dba4e813b";

test("builds the avatar url from the SHA-256 hash of the email", async () => {
  const url = await buildGravatarUrl("test@example.com");

  assert.equal(url, `https://www.gravatar.com/avatar/${EXAMPLE_EMAIL_HASH}?s=48&d=404`);
});

test("ignores letter case and surrounding spaces in the email", async () => {
  const url = await buildGravatarUrl("  Test@Example.COM ");

  assert.equal(url, await buildGravatarUrl("test@example.com"));
});
