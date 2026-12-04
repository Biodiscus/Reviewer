import { getFileExtension } from "../common/fileExtension.js";
import { bundledLanguages, createHighlighter, createJavaScriptRegexEngine, type HighlightedToken } from "./vendor/shiki.js";
import { createSpan } from "./dom.js";

const THEMES = { light: "github-light", dark: "github-dark" };

const highlighter = await createHighlighter({
  themes: Object.values(THEMES),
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

export function createHighlightedSpan(code: string, language: string): HTMLElement {
  return createHighlightedLine(highlightTokens(code, language)[0]);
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
  return highlighter.codeToTokens(code, { lang: language, themes: THEMES, defaultColor: false }).tokens;
}

function createHighlightedLine(tokens: HighlightedToken[]): HTMLElement {
  const span = document.createElement("span");
  for (const token of tokens) {
    const tokenSpan = createSpan("token", token.content);
    tokenSpan.style.setProperty("--token-light", token.htmlStyle["--shiki-light"]);
    tokenSpan.style.setProperty("--token-dark", token.htmlStyle["--shiki-dark"]);
    span.append(tokenSpan);
  }
  return span;
}
