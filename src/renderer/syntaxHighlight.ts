import { getFileExtension } from "../common/fileExtension.js";
import hljs from "./vendor/highlight.min.js";

export function findLanguage(path: string): string | undefined {
  const extension = getFileExtension(path);
  return hljs.getLanguage(extension) ? extension : undefined;
}

export function createHighlightedSpan(code: string, language: string): HTMLElement {
  const highlightedHtml = hljs.highlight(code, { language, ignoreIllegals: true }).value;
  const span = document.createElement("span");
  span.innerHTML = highlightedHtml;
  return span;
}
