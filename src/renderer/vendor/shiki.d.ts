export interface HighlightedToken {
  content: string;
  htmlStyle: Record<string, string>;
}

export interface Highlighter {
  loadLanguage(language: string): Promise<void>;
  codeToTokens(
    code: string,
    options: { lang: string; themes: { light: string; dark: string }; defaultColor: false },
  ): { tokens: HighlightedToken[][] };
}

export const bundledLanguages: Record<string, unknown>;
export function createHighlighter(options: { themes: string[]; langs: string[]; engine: unknown }): Promise<Highlighter>;
export function createJavaScriptRegexEngine(): unknown;
