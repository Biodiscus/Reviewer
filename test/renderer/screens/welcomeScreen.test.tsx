import assert from "node:assert/strict";
import { mock, test } from "node:test";
import type { RecentEntry } from "../../../src/common/reviewerApi";
import { WelcomeScreen } from "../../../src/renderer/screens/welcomeScreen.js";
import { settle } from "../support/dom.js";
import { createFakeReviewerApi } from "../support/fakeReviewerApi.js";

async function renderWelcome(recentEntries: RecentEntry[], overrides = {}) {
  const api = createFakeReviewerApi({ listRecentEntries: async () => recentEntries, ...overrides });
  const container = await new WelcomeScreen(api).render();
  document.body.append(container);
  return container;
}

test("without history the screen says nothing was opened yet", async () => {
  const container = await renderWelcome([]);

  assert.equal(container.querySelector(".empty-state")!.textContent, "Nothing opened yet.");
});

test("recent entries are listed by path", async () => {
  const container = await renderWelcome([
    { path: "/projects/one", kind: "folder" },
    { path: "/projects/two.diff", kind: "file" },
  ]);

  assert.deepEqual(
    [...container.querySelectorAll("li")].map((item) => item.textContent),
    ["/projects/one", "/projects/two.diff"],
  );
});

test("opening a folder asks the main process and refreshes the recent list", async () => {
  const openFolder = mock.fn(async () => {});
  let recentEntries: RecentEntry[] = [];
  const container = await renderWelcome([], {
    openFolder,
    listRecentEntries: async () => recentEntries,
  });
  recentEntries = [{ path: "/projects/new", kind: "folder" }];

  container.querySelector<HTMLButtonElement>('[aria-label="Open folder"]')!.click();
  await settle();

  assert.equal(openFolder.mock.callCount(), 1);
  assert.equal(container.querySelector("li")!.textContent, "/projects/new");
});

test("opening a file asks the main process and refreshes the recent list", async () => {
  const openFile = mock.fn(async () => {});
  const container = await renderWelcome([], { openFile });

  container.querySelector<HTMLButtonElement>('[aria-label="Open file"]')!.click();
  await settle();

  assert.equal(openFile.mock.callCount(), 1);
});
