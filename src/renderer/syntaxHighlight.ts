import { getFileExtension } from "../common/fileExtension.js";
import { bundledLanguages, createHighlighter, createJavaScriptRegexEngine } from "./vendor/shiki.js";
import { createSpan } from "./dom.js";

const THEMES = { light: "github-light", dark: "github-dark" };

const highlighter = await createHighlighter({
  themes: Object.values(THEMES),
  langs: [],
  engine: createJavaScriptRegexEngine(),
});

export function findLanguage(path: string): string | undefined {
  const extension = getFileExtension(path);
  return Object.hasOwn(bundledLanguages, extension) ? extension : undefined;
}

export async function loadLanguageForPath(path: string): Promise<void> {
  const language = findLanguage(path);
  if (language !== undefined) {
    await highlighter.loadLanguage(language);
  }
}

export function createHighlightedSpan(code: string, language: string): HTMLElement {
  const { tokens } = highlighter.codeToTokens(code, { lang: language, themes: THEMES, defaultColor: false });
  const span = document.createElement("span");
  for (const token of tokens[0]) {
    const tokenSpan = createSpan("token", token.content);
    tokenSpan.style.setProperty("--token-light", token.htmlStyle["--shiki-light"]);
    tokenSpan.style.setProperty("--token-dark", token.htmlStyle["--shiki-dark"]);
    span.append(tokenSpan);
  }
  return span;
}
