import type { Settings } from "../reviewerApi";
import { DEFAULT_SETTINGS, validateSettings } from "./settings.js";

export const EDITOR_SETTING_NAMES: (keyof Settings)[] = [
  "hiddenFilePatterns",
  "diffFontFamily",
  "diffFontSize",
  "tabSize",
  "showFontLigatures",
  "showContextLines",
  "markViewedOnScroll",
  "gravatarEmail",
  "claudeModel",
  "claudeEffort",
  "autoSendReview",
  "autoSendDelaySeconds",
];

export function buildEditorSettings(readSetting: (name: keyof Settings) => unknown): Settings {
  const configured = Object.fromEntries(EDITOR_SETTING_NAMES.map((name) => [name, readSetting(name)]));
  return validateSettings({ ...DEFAULT_SETTINGS, ...configured });
}
