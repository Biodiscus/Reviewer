export interface HighlightedToken {
  content: string;
  color?: string;
}

export interface ThemeScopeRule {
  scope: string | string[];
  settings: { foreground?: string };
}

export interface Theme {
  name: string;
  tokenColors: ThemeScopeRule[];
}

export interface Highlighter {
  loadLanguage(language: string): Promise<void>;
  codeToTokens(code: string, options: { lang: string; theme: string }): { tokens: HighlightedToken[][] };
}

export const bundledLanguages: Record<string, unknown>;
export function createCssVariablesTheme(options: { name: string }): Theme;
export function createHighlighter(options: { themes: Theme[]; langs: string[]; engine: unknown }): Promise<Highlighter>;
export function createJavaScriptRegexEngine(): unknown;
