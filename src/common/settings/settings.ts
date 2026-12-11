import { CLAUDE_EFFORTS, CLAUDE_MODEL_OPTIONS, DEFAULT_CLAUDE_MODEL } from "../claude/claudeModels";
import { DEFAULT_HIDDEN_FILE_PATTERNS } from "../files/hiddenFiles";
import { GENERIC_MONOSPACE } from "./fontFamily";
import { DEFAULT_KEYMAP, validateKeymap } from "./keymap";
import { DEFAULT_UI_SCALE_PERCENT, UI_SCALE_PERCENT_RANGE } from "./uiScale";
import type { Accent, ClaudeEffort, Settings, Theme } from "../reviewerApi";

const THEMES: Theme[] = ["system", "light", "dark"];
const ACCENTS: Accent[] = ["green", "blue", "purple", "orange"];
const DIFF_FONT_SIZE_RANGE = { min: 8, max: 32 };
const TAB_SIZE_RANGE = { min: 1, max: 16 };
const AUTO_SEND_DELAY_SECONDS_RANGE = { min: 1, max: 300 };
const RECENT_LIST_SIZE_RANGE = { min: 1, max: 50 };
const EMAIL_PATTERN = /^\S+@\S+$/;

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  accent: "green",
  uiScalePercent: DEFAULT_UI_SCALE_PERCENT,
  diffFontSize: 13,
  tabSize: 4,
  diffFontFamily: GENERIC_MONOSPACE,
  showOnlyMonospaceFonts: true,
  showFontLigatures: false,
  showContextLines: true,
  markViewedOnScroll: true,
  hiddenFilePatterns: DEFAULT_HIDDEN_FILE_PATTERNS,
  openProjectsInNewWindow: false,
  recentListSize: 10,
  checkForUpdatesOnStartup: true,
  gravatarEmail: "",
  claudeModel: DEFAULT_CLAUDE_MODEL,
  claudeEffort: "high",
  autoSendReview: true,
  autoSendDelaySeconds: 10,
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
  if (typeof candidate.markViewedOnScroll !== "boolean") {
    throw new Error(`Invalid markViewedOnScroll: ${candidate.markViewedOnScroll}`);
  }
  if (typeof candidate.showOnlyMonospaceFonts !== "boolean") {
    throw new Error(`Invalid showOnlyMonospaceFonts: ${candidate.showOnlyMonospaceFonts}`);
  }
  if (typeof candidate.openProjectsInNewWindow !== "boolean") {
    throw new Error(`Invalid openProjectsInNewWindow: ${candidate.openProjectsInNewWindow}`);
  }
  if (typeof candidate.checkForUpdatesOnStartup !== "boolean") {
    throw new Error(`Invalid checkForUpdatesOnStartup: ${candidate.checkForUpdatesOnStartup}`);
  }
  if (typeof candidate.diffFontFamily !== "string" || candidate.diffFontFamily.trim() === "") {
    throw new Error(`Invalid diffFontFamily: ${candidate.diffFontFamily}`);
  }
  if (typeof candidate.gravatarEmail !== "string" || !isEmptyOrEmail(candidate.gravatarEmail.trim())) {
    throw new Error(`Invalid gravatarEmail: ${candidate.gravatarEmail}`);
  }
  if (typeof candidate.autoSendReview !== "boolean") {
    throw new Error(`Invalid autoSendReview: ${candidate.autoSendReview}`);
  }
  if (!CLAUDE_MODEL_OPTIONS.some((model) => model.id === candidate.claudeModel)) {
    throw new Error(`Invalid claudeModel: ${candidate.claudeModel}`);
  }
  if (!CLAUDE_EFFORTS.includes(candidate.claudeEffort as ClaudeEffort)) {
    throw new Error(`Invalid claudeEffort: ${candidate.claudeEffort}`);
  }
  return {
    theme: candidate.theme as Theme,
    accent: candidate.accent as Accent,
    uiScalePercent: readIntegerInRange("uiScalePercent", candidate.uiScalePercent, UI_SCALE_PERCENT_RANGE),
    diffFontSize: readIntegerInRange("diffFontSize", candidate.diffFontSize, DIFF_FONT_SIZE_RANGE),
    tabSize: readIntegerInRange("tabSize", candidate.tabSize, TAB_SIZE_RANGE),
    diffFontFamily: candidate.diffFontFamily.trim(),
    showOnlyMonospaceFonts: candidate.showOnlyMonospaceFonts,
    showFontLigatures: candidate.showFontLigatures,
    showContextLines: candidate.showContextLines,
    markViewedOnScroll: candidate.markViewedOnScroll,
    hiddenFilePatterns: validateHiddenFilePatterns(candidate.hiddenFilePatterns),
    openProjectsInNewWindow: candidate.openProjectsInNewWindow,
    recentListSize: readIntegerInRange("recentListSize", candidate.recentListSize, RECENT_LIST_SIZE_RANGE),
    checkForUpdatesOnStartup: candidate.checkForUpdatesOnStartup,
    gravatarEmail: candidate.gravatarEmail.trim(),
    claudeModel: candidate.claudeModel as string,
    claudeEffort: candidate.claudeEffort as ClaudeEffort,
    autoSendReview: candidate.autoSendReview,
    autoSendDelaySeconds: readIntegerInRange(
      "autoSendDelaySeconds",
      candidate.autoSendDelaySeconds,
      AUTO_SEND_DELAY_SECONDS_RANGE,
    ),
    keymap: validateKeymap(candidate.keymap),
  };
}

export function validateHiddenFilePatterns(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every((pattern) => typeof pattern === "string")) {
    throw new Error(`Invalid hiddenFilePatterns: ${value}`);
  }
  return value.map((pattern) => pattern.trim()).filter((pattern) => pattern !== "");
}

function isEmptyOrEmail(value: string): boolean {
  return value === "" || EMAIL_PATTERN.test(value);
}

function readIntegerInRange(name: string, value: unknown, range: { min: number; max: number }): number {
  const isValid = Number.isInteger(value) && (value as number) >= range.min && (value as number) <= range.max;
  if (!isValid) {
    throw new Error(`Invalid ${name}: ${value} (expected a whole number from ${range.min} to ${range.max})`);
  }
  return value as number;
}
