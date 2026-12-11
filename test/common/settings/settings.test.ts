import assert from "node:assert/strict";
import { test } from "node:test";
import type { Settings } from "../../../src/common/reviewerApi";
import { DEFAULT_SETTINGS, validateHiddenFilePatterns, validateSettings } from "../../../src/common/settings/settings";

test("the default settings are valid", () => {
  const result = validateSettings(DEFAULT_SETTINGS);

  assert.deepEqual(result, DEFAULT_SETTINGS);
});

test("unknown keys are dropped", () => {
  const result = validateSettings({ ...DEFAULT_SETTINGS, extra: "value" });

  assert.deepEqual(result, DEFAULT_SETTINGS);
});

test("trims the Gravatar email", () => {
  const result = validateSettings({ ...DEFAULT_SETTINGS, gravatarEmail: " robin@example.com " });

  assert.equal(result.gravatarEmail, "robin@example.com");
});

test("trims the hidden file patterns and drops empty ones", () => {
  const result = validateSettings({ ...DEFAULT_SETTINGS, hiddenFilePatterns: [" *.md ", "", "  "] });

  assert.deepEqual(result.hiddenFilePatterns, ["*.md"]);
});

test("hidden file patterns that are not a list of strings are rejected", () => {
  assert.throws(() => validateHiddenFilePatterns(undefined));
  assert.throws(() => validateHiddenFilePatterns(["*.md", 5]));
});

const invalidSettings: [string, Partial<Settings> | Record<string, unknown>][] = [
  ["an unknown theme", { theme: "purple" }],
  ["an unknown accent", { accent: "teal" as unknown as Settings["accent"] }],
  ["a scale below the minimum", { uiScalePercent: 49 }],
  ["a scale above the maximum", { uiScalePercent: 201 }],
  ["a fractional scale", { uiScalePercent: 99.5 }],
  ["a font size below the minimum", { diffFontSize: 7 }],
  ["a font size above the maximum", { diffFontSize: 33 }],
  ["a fractional font size", { diffFontSize: 12.5 }],
  ["a font size that is not a number", { diffFontSize: Number.NaN }],
  ["a tab size of zero", { tabSize: 0 }],
  ["a tab size above the maximum", { tabSize: 17 }],
  ["an empty font family", { diffFontFamily: "  " }],
  ["a font family that is not a string", { diffFontFamily: 12 as unknown as string }],
  ["a monospace-only setting that is not a boolean", { showOnlyMonospaceFonts: "yes" as unknown as boolean }],
  ["a ligature setting that is not a boolean", { showFontLigatures: "yes" as unknown as boolean }],
  ["a context line setting that is not a boolean", { showContextLines: "yes" }],
  ["a mark viewed setting that is not a boolean", { markViewedOnScroll: "yes" as unknown as boolean }],
  ["hidden file patterns that are not a list", { hiddenFilePatterns: "*.md" as unknown as string[] }],
  ["a hidden file pattern that is not a string", { hiddenFilePatterns: [5] as unknown as string[] }],
  ["a new window setting that is not a boolean", { openProjectsInNewWindow: "yes" }],
  ["an update check setting that is not a boolean", { checkForUpdatesOnStartup: "yes" }],
  ["a recent list size of zero", { recentListSize: 0 }],
  ["a recent list size above the maximum", { recentListSize: 51 }],
  ["a Gravatar email without an at sign", { gravatarEmail: "robin" }],
  ["a Gravatar email that is not a string", { gravatarEmail: 5 as unknown as string }],
  ["an auto send setting that is not a boolean", { autoSendReview: "yes" as unknown as boolean }],
  ["an auto send delay of zero", { autoSendDelaySeconds: 0 }],
  ["an auto send delay above the maximum", { autoSendDelaySeconds: 301 }],
  ["a fractional auto send delay", { autoSendDelaySeconds: 2.5 }],
  ["an unknown Claude model", { claudeModel: "claude-unknown" }],
  ["an unknown Claude effort", { claudeEffort: "extreme" as unknown as Settings["claudeEffort"] }],
];

for (const [description, override] of invalidSettings) {
  test(`rejects ${description}`, () => {
    assert.throws(() => validateSettings({ ...DEFAULT_SETTINGS, ...override }));
  });
}
