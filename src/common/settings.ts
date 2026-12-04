import { DEFAULT_KEYMAP, validateKeymap } from "./keymap";
import type { Settings, Theme } from "./reviewerApi";

const THEMES: Theme[] = ["system", "light", "dark"];
const DIFF_FONT_SIZE_RANGE = { min: 8, max: 32 };
const RECENT_LIST_SIZE_RANGE = { min: 1, max: 50 };

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  diffFontSize: 13,
  showContextLines: true,
  openProjectsInNewWindow: false,
  recentListSize: 10,
  keymap: DEFAULT_KEYMAP,
};

export function validateSettings(value: unknown): Settings {
  const candidate = value as Partial<Settings>;
  if (!THEMES.includes(candidate.theme as Theme)) {
    throw new Error(`Invalid theme: ${candidate.theme}`);
  }
  if (typeof candidate.showContextLines !== "boolean") {
    throw new Error(`Invalid showContextLines: ${candidate.showContextLines}`);
  }
  if (typeof candidate.openProjectsInNewWindow !== "boolean") {
    throw new Error(`Invalid openProjectsInNewWindow: ${candidate.openProjectsInNewWindow}`);
  }
  return {
    theme: candidate.theme as Theme,
    diffFontSize: readIntegerInRange("diffFontSize", candidate.diffFontSize, DIFF_FONT_SIZE_RANGE),
    showContextLines: candidate.showContextLines,
    openProjectsInNewWindow: candidate.openProjectsInNewWindow,
    recentListSize: readIntegerInRange("recentListSize", candidate.recentListSize, RECENT_LIST_SIZE_RANGE),
    keymap: validateKeymap(candidate.keymap),
  };
}

function readIntegerInRange(name: string, value: unknown, range: { min: number; max: number }): number {
  const isValid = Number.isInteger(value) && (value as number) >= range.min && (value as number) <= range.max;
  if (!isValid) {
    throw new Error(`Invalid ${name}: ${value} (expected a whole number from ${range.min} to ${range.max})`);
  }
  return value as number;
}
