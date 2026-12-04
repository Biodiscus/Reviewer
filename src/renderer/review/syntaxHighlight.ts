import { getFileExtension } from "../../common/files/fileExtension.js";
import {
  bundledLanguages,
  createCssVariablesTheme,
  createHighlighter,
  createJavaScriptRegexEngine,
  type HighlightedToken,
} from "../vendor/shiki.js";
import { createSpan } from "../ui/dom.js";

const THEME_NAME = "reviewer";
const TYPE_SCOPES = ["entity.name.type", "entity.other.inherited-class", "support.type.primitive", "support.type.builtin"];

// The theme only names CSS variables, which styles.css maps to the palette, so light and dark need no second theme.
const cssVariablesTheme = createCssVariablesTheme({ name: THEME_NAME });
const reviewerTheme = {
  ...cssVariablesTheme,
  tokenColors: [
    ...cssVariablesTheme.tokenColors,
    { scope: TYPE_SCOPES, settings: { foreground: "var(--color-syntax-type)" } },
  ],
};

const highlighter = await createHighlighter({
  themes: [reviewerTheme],
  langs: [],
  engine: createJavaScriptRegexEngine(),
});

export function isKnownLanguage(language: string): boolean {
  return Object.hasOwn(bundledLanguages, language);
}

export function findLanguage(path: string): string | undefined {
  const extension = getFileExtension(path);
  return isKnownLanguage(extension) ? extension : undefined;
}

export async function loadLanguage(language: string): Promise<void> {
  await highlighter.loadLanguage(language);
}

export async function loadLanguageForPath(path: string): Promise<void> {
  const language = findLanguage(path);
  if (language !== undefined) {
    await highlighter.loadLanguage(language);
  }
}

export function highlightLine(code: string, language: string): HighlightedToken[] {
  return highlightTokens(code, language)[0];
}

export function createHighlightedSpan(code: string, language: string): HTMLElement {
  return createHighlightedLine(highlightLine(code, language));
}

export function createHighlightedBlock(code: string, language: string): HTMLElement {
  const block = document.createElement("span");
  highlightTokens(code, language).forEach((tokenLine, index) => {
    if (index > 0) {
      block.append("\n");
    }
    block.append(createHighlightedLine(tokenLine));
  });
  return block;
}

function highlightTokens(code: string, language: string): HighlightedToken[][] {
  return highlighter.codeToTokens(code, { lang: language, theme: THEME_NAME }).tokens;
}

function createHighlightedLine(tokens: HighlightedToken[]): HTMLElement {
  const span = document.createElement("span");
  for (const token of tokens) {
    const tokenSpan = createSpan("token", token.content);
    tokenSpan.style.color = token.color ?? "";
    span.append(tokenSpan);
  }
  return span;
}
