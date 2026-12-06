import assert from "node:assert/strict";
import { test } from "node:test";
import type { ReviewerApi } from "../../../src/common/reviewerApi";
import { createUpdateSection } from "../../../src/renderer/updates/updateSection.js";
import { settle } from "../support/dom.js";
import { createFakeReviewerApi } from "../support/fakeReviewerApi.js";

async function openSection(overrides: Partial<ReviewerApi> = {}): Promise<HTMLElement> {
  const section = createUpdateSection(createFakeReviewerApi(overrides));
  document.body.append(section);
  await settle();
  return section;
}

async function clickCheckButton(section: HTMLElement): Promise<void> {
  section.querySelector<HTMLButtonElement>('[aria-label="Check for updates"]')!.click();
  await settle();
}

test("the section shows the current version", async () => {
  const section = await openSection({ getAppVersion: async () => "2.3.4" });

  assert.match(section.textContent!, /Version 2\.3\.4/);
});

test("checking says so when the app is up to date", async () => {
  const section = await openSection();

  await clickCheckButton(section);

  assert.equal(section.querySelector(".update-check-status")!.textContent, "You are up to date");
});

test("checking names the newer version when there is one", async () => {
  const section = await openSection({
    checkForUpdates: async () => ({ latestVersion: "v9.0.0", isNewerVersionAvailable: true }),
  });

  await clickCheckButton(section);

  assert.equal(section.querySelector(".update-check-status")!.textContent, "Version v9.0.0 is available");
});

test("a failed check shows the reason and can be retried", async () => {
  const section = await openSection({ checkForUpdates: () => Promise.reject(new Error("offline")) });

  await clickCheckButton(section);

  assert.equal(section.querySelector(".update-check-status")!.textContent, "Could not check for updates: offline");
  assert.equal(section.querySelector<HTMLButtonElement>("button")!.disabled, false);
});
