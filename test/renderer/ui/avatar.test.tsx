import assert from "node:assert/strict";
import { test } from "node:test";
import { h } from "../../../src/renderer/vendor/preact.js";
import { Avatar } from "../../../src/renderer/ui/avatar.js";
import { mount, settle } from "../support/dom.js";

test("without a picture the user gets an icon", () => {
  const container = mount(<Avatar author="user" userAvatarUrl={undefined} />);

  assert.ok(container.querySelector("svg.icon"));
  assert.equal(container.querySelector("img"), null);
});

test("Claude always gets an icon, even when the user has a picture", () => {
  const container = mount(<Avatar author="claude" userAvatarUrl="https://gravatar/x" />);

  assert.ok(container.querySelector("svg.icon"));
  assert.equal(container.querySelector("img"), null);
});

test("the picture stays hidden behind the icon until it has loaded", async () => {
  const container = mount(<Avatar author="user" userAvatarUrl="https://gravatar/x" />);
  const image = container.querySelector("img")!;
  assert.equal(image.hidden, true);
  assert.ok(container.querySelector("svg.icon"));

  image.dispatchEvent(new Event("load"));
  await settle();

  assert.equal(container.querySelector("img")!.hidden, false);
  assert.equal(container.querySelector("svg.icon"), null);
});
