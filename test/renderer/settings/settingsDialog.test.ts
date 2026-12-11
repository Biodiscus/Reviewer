import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import type { ReviewerApi, Settings } from "../../../src/common/reviewerApi";
import { DEFAULT_SETTINGS } from "../../../src/common/settings/settings";
import { SettingsDialog } from "../../../src/renderer/settings/settingsDialog.js";
import { pressKey, settle } from "../support/dom.js";
import { createFakeReviewerApi } from "../support/fakeReviewerApi.js";

async function openDialog(overrides: Partial<ReviewerApi> = {}) {
  window.queryLocalFonts = async () => [{ family: "Fira Code" }, { family: "Inter" }];
  const saveSettings = mock.fn(async (_settings: Settings) => {});
  const api = createFakeReviewerApi({
    saveSettings,
    getClaudeAccount: async () => ({ isLoggedIn: false }),
    ...overrides,
  });
  const settingsDialog = new SettingsDialog(api);
  await settingsDialog.open();
  await settle();
  const dialog = document.querySelector<HTMLDialogElement>("dialog.settings")!;
  return { settingsDialog, dialog, saveSettings };
}

function findField(dialog: HTMLElement, label: string): HTMLInputElement & HTMLSelectElement {
  const field = [...dialog.querySelectorAll("label")].find((candidate) => candidate.firstChild?.textContent === label);
  return field!.querySelector("input, select") as HTMLInputElement & HTMLSelectElement;
}

function changeField(field: HTMLElement): void {
  field.dispatchEvent(new Event("change", { bubbles: true }));
}

function showCategory(dialog: HTMLElement, label: string): void {
  [...dialog.querySelectorAll<HTMLElement>("nav button")].find((button) => button.textContent === label)!.click();
}

beforeEach(() => {
  document.body.replaceChildren();
  delete document.documentElement.dataset.accent;
});

test("the dialog opens modal with the general settings first", async () => {
  const { dialog } = await openDialog();

  assert.equal(dialog.open, true);
  assert.equal(dialog.querySelector("h1")!.textContent, "Settings");
  const visibleSections = [...dialog.querySelectorAll("section")].filter((section) => !section.hidden);
  assert.deepEqual(visibleSections.map((section) => section.querySelector("h2")!.textContent), ["General"]);
});

test("the dialog shows the saved settings", async () => {
  // happy-dom only keeps the selected option when it is one of the first two, so the theme is "light".
  const { dialog } = await openDialog({ getSettings: async () => ({ ...DEFAULT_SETTINGS, theme: "light", recentListSize: 7 }) });

  assert.equal(findField(dialog, "Theme").value, "light");
  assert.equal(findField(dialog, "Recent list size").value, "7");
});

test("opening the dialog twice shows only one", async () => {
  const { settingsDialog } = await openDialog();

  await settingsDialog.open();

  assert.equal(document.querySelectorAll("dialog.settings").length, 1);
});

test("choosing a category shows only that category", async () => {
  const { dialog } = await openDialog();

  showCategory(dialog, "Diff");

  const visibleSections = [...dialog.querySelectorAll("section")].filter((section) => !section.hidden);
  assert.deepEqual(visibleSections.map((section) => section.querySelector("h2")!.textContent), ["Diff"]);
  assert.equal(dialog.querySelector("nav .selected")!.textContent, "Diff");
});

test("changing a setting saves all settings with the change", async () => {
  const { dialog, saveSettings } = await openDialog();
  const theme = findField(dialog, "Theme");

  theme.value = "light";
  changeField(theme);
  await settle();

  const [savedSettings] = saveSettings.mock.calls[0].arguments;
  assert.deepEqual(savedSettings, { ...DEFAULT_SETTINGS, theme: "light" });
});

test("a number setting is saved as a number", async () => {
  const { dialog, saveSettings } = await openDialog();
  const recentListSize = findField(dialog, "Recent list size");

  recentListSize.value = "12";
  changeField(recentListSize);
  await settle();

  assert.equal(saveSettings.mock.calls[0].arguments[0].recentListSize, 12);
});

test("a checkbox setting is saved as a boolean", async () => {
  const { dialog, saveSettings } = await openDialog();
  const showContext = findField(dialog, "Show unchanged context lines");

  showContext.checked = !DEFAULT_SETTINGS.showContextLines;
  changeField(showContext);
  await settle();

  assert.equal(saveSettings.mock.calls[0].arguments[0].showContextLines, !DEFAULT_SETTINGS.showContextLines);
});

test("the mark viewed on scroll setting is saved", async () => {
  const { dialog, saveSettings } = await openDialog();
  const markViewed = findField(dialog, "Mark a file as viewed when scrolling past it");

  markViewed.checked = !DEFAULT_SETTINGS.markViewedOnScroll;
  changeField(markViewed);
  await settle();

  assert.equal(saveSettings.mock.calls[0].arguments[0].markViewedOnScroll, !DEFAULT_SETTINGS.markViewedOnScroll);
});

test("the hidden file patterns are saved as a list", async () => {
  const { dialog, saveSettings } = await openDialog();
  const hiddenFiles = findField(dialog, "Hidden files (comma separated globs)");

  hiddenFiles.value = "*.md, docs/**";
  changeField(hiddenFiles);
  await settle();

  assert.deepEqual(saveSettings.mock.calls[0].arguments[0].hiddenFilePatterns, ["*.md", "docs/**"]);
});

test("the updates page holds the startup check setting and the version check", async () => {
  const { dialog } = await openDialog();

  showCategory(dialog, "Updates");

  const visibleSection = [...dialog.querySelectorAll("section")].find((section) => !section.hidden)!;
  assert.equal(visibleSection.querySelector("h2")!.textContent, "Updates");
  assert.equal(findField(dialog, "Check for updates on startup").checked, true);
  assert.ok(visibleSection.querySelector('[aria-label="Check for updates"]'));
});

test("turning off the startup update check is saved", async () => {
  const { dialog, saveSettings } = await openDialog();
  const checkOnStartup = findField(dialog, "Check for updates on startup");

  checkOnStartup.checked = false;
  changeField(checkOnStartup);
  await settle();

  assert.equal(saveSettings.mock.calls[0].arguments[0].checkForUpdatesOnStartup, false);
});

test("a value outside the allowed range is not saved", async () => {
  const { dialog, saveSettings } = await openDialog();
  const tabSize = findField(dialog, "Tab width (spaces)");

  tabSize.value = "99";
  changeField(tabSize);
  await settle();

  assert.equal(saveSettings.mock.callCount(), 0);
});

test("changing the accent applies it right away", async () => {
  const { dialog } = await openDialog();
  const accent = findField(dialog, "Accent colour");

  accent.value = "orange";
  changeField(accent);
  await settle();

  assert.equal(document.documentElement.dataset.accent, "orange");
});

test("the diff font list holds the installed fonts", async () => {
  const { dialog } = await openDialog();

  const fonts = [...findField(dialog, "Diff font").options].map((option) => option.value);
  assert.ok(fonts.includes("Fira Code"));
  assert.ok(fonts.includes("Inter"));
});

test("rebinding a key in the keymap saves the new keymap", async () => {
  const { dialog, saveSettings } = await openDialog();
  showCategory(dialog, "Keymap");
  const [firstInput] = dialog.querySelectorAll<HTMLInputElement>(".keymap-row input");

  firstInput.dispatchEvent(new KeyboardEvent("keydown", { key: "k", code: "KeyK", ctrlKey: true, altKey: true, bubbles: true }));
  await settle();

  assert.equal(saveSettings.mock.calls[0].arguments[0].keymap.openFile, "CommandOrControl+Alt+K");
});

test("choosing a Claude model saves it", async () => {
  const { dialog, saveSettings } = await openDialog();
  showCategory(dialog, "Claude");

  dialog.querySelectorAll<HTMLElement>("[role=radio]")[2].click();
  await settle();

  assert.equal(saveSettings.mock.calls[0].arguments[0].claudeModel, "claude-sonnet-5-5");
});

test("the close button closes the dialog and removes it from the page", async () => {
  const { dialog } = await openDialog();

  dialog.querySelector<HTMLElement>('[aria-label="Close"]')!.click();
  await settle();

  assert.equal(document.querySelector("dialog.settings"), null);
});

test("the close shortcut closes the dialog", async () => {
  const { dialog } = await openDialog();

  pressKey("Escape");
  await settle();

  assert.equal(dialog.open, false);
});

test("the dialog can be opened again after it was closed", async () => {
  const { settingsDialog, dialog } = await openDialog();
  dialog.querySelector<HTMLElement>('[aria-label="Close"]')!.click();
  await settle();

  await settingsDialog.open();

  assert.equal(document.querySelectorAll("dialog.settings").length, 1);
});

test("the auto send delay can only be edited while auto send is on", async () => {
  const { dialog } = await openDialog();
  const autoSend = findField(dialog, "Send the review automatically when inactive");
  const delay = findField(dialog, "Seconds of inactivity before sending");

  autoSend.checked = false;
  changeField(autoSend);
  const isDisabledWhenOff = delay.disabled;
  autoSend.checked = true;
  changeField(autoSend);

  assert.equal(isDisabledWhenOff, true);
  assert.equal(delay.disabled, false);
});
