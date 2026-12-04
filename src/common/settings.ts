import { GENERIC_MONOSPACE } from "./fontFamily";
import { DEFAULT_KEYMAP, validateKeymap } from "./keymap";
import type { Accent, Settings, Theme } from "./reviewerApi";

const THEMES: Theme[] = ["system", "light", "dark"];
const ACCENTS: Accent[] = ["green", "blue", "purple", "orange"];
const DIFF_FONT_SIZE_RANGE = { min: 8, max: 32 };
const TAB_SIZE_RANGE = { min: 1, max: 16 };
const RECENT_LIST_SIZE_RANGE = { min: 1, max: 50 };

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  accent: "green",
  diffFontSize: 13,
  tabSize: 4,
  diffFontFamily: GENERIC_MONOSPACE,
  showOnlyMonospaceFonts: true,
  showFontLigatures: false,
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
  if (!ACCENTS.includes(candidate.accent as Accent)) {
    throw new Error(`Invalid accent: ${candidate.accent}`);
  }
  if (typeof candidate.showFontLigatures !== "boolean") {
    throw new Error(`Invalid showFontLigatures: ${candidate.showFontLigatures}`);
  }
  if (typeof candidate.showContextLines !== "boolean") {
    throw new Error(`Invalid showContextLines: ${candidate.showContextLines}`);
  }
  if (typeof candidate.showOnlyMonospaceFonts !== "boolean") {
    throw new Error(`Invalid showOnlyMonospaceFonts: ${candidate.showOnlyMonospaceFonts}`);
  }
  if (typeof candidate.openProjectsInNewWindow !== "boolean") {
    throw new Error(`Invalid openProjectsInNewWindow: ${candidate.openProjectsInNewWindow}`);
  }
  if (typeof candidate.diffFontFamily !== "string" || candidate.diffFontFamily.trim() === "") {
    throw new Error(`Invalid diffFontFamily: ${candidate.diffFontFamily}`);
  }
  return {
    theme: candidate.theme as Theme,
    accent: candidate.accent as Accent,
    diffFontSize: readIntegerInRange("diffFontSize", candidate.diffFontSize, DIFF_FONT_SIZE_RANGE),
    tabSize: readIntegerInRange("tabSize", candidate.tabSize, TAB_SIZE_RANGE),
    diffFontFamily: candidate.diffFontFamily.trim(),
    showOnlyMonospaceFonts: candidate.showOnlyMonospaceFonts,
    showFontLigatures: candidate.showFontLigatures,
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
