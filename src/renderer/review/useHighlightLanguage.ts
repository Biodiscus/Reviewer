import { useEffect } from "../vendor/preact.js";
import { findLanguage, isLanguageLoaded, loadLanguage } from "./syntaxHighlight.js";

// Gives the language of the file once its grammar is loaded, and nothing before that, so the code shows plain first
export function useHighlightLanguage(path: string): string | undefined {
  const language = findLanguage(path);
  useEffect(() => {
    if (language !== undefined) {
      loadLanguage(language).catch((error) => console.error(`Loading the ${language} highlighting failed`, error));
    }
  }, [language]);
  return language !== undefined && isLanguageLoaded(language) ? language : undefined;
}
