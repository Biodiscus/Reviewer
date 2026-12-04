import { diffSuggestion, type SuggestionLine } from "../../common/review/suggestion.js";
import { createSpan } from "../ui/dom.js";
import { joinClasses } from "../ui/classNames.js";
import { createHighlightedBlock, createHighlightedSpan, isKnownLanguage, loadLanguage } from "../review/syntaxHighlight.js";
import { Marked } from "../vendor/marked.js";
import { h, useLayoutEffect, useRef } from "../vendor/preact.js";

const CODE_LANGUAGE_CLASS_PREFIX = "language-";

// Raw HTML typed in a comment is shown as text instead of being rendered.
const markdownParser = new Marked({
  breaks: true,
  renderer: { html: ({ text }) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;") },
});

interface MarkdownViewProps {
  markdown: string;
  commentedCode: string[];
  commentedLanguage: string | undefined;
  class?: string;
  hidden?: boolean;
}

export function MarkdownView({ markdown, commentedCode, commentedLanguage, class: className, hidden }: MarkdownViewProps) {
  const viewRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    renderMarkdown(viewRef.current!, markdown, commentedCode, commentedLanguage);
  }, [markdown, commentedCode, commentedLanguage]);
  return (
    <div
      class={joinClasses("markdown-view", className)}
      hidden={hidden}
      ref={viewRef}
      onClick={(event) => event.preventDefault()}
    />
  );
}

async function renderMarkdown(
  view: HTMLElement,
  markdown: string,
  commentedCode: string[],
  commentedLanguage: string | undefined,
): Promise<void> {
  view.innerHTML = markdownParser.parse(markdown, { async: false });
  showSuggestionsAsDiff(view, commentedCode, commentedLanguage);
  await highlightCodeBlocks(view);
}

async function highlightCodeBlocks(view: HTMLElement): Promise<void> {
  const codeBlocks = view.querySelectorAll(`code[class^="${CODE_LANGUAGE_CLASS_PREFIX}"]`);
  for (const codeBlock of codeBlocks) {
    const language = codeBlock.className.slice(CODE_LANGUAGE_CLASS_PREFIX.length);
    if (isKnownLanguage(language)) {
      await loadLanguage(language);
      codeBlock.replaceChildren(createHighlightedBlock(codeBlock.textContent, language));
    }
  }
}

function showSuggestionsAsDiff(view: HTMLElement, commentedCode: string[], language: string | undefined): void {
  const suggestionBlocks = view.querySelectorAll("code.language-suggestion");
  suggestionBlocks.forEach((suggestionBlock) => {
    const diff = document.createElement("div");
    diff.className = "suggestion-diff";
    const suggestionLines = diffSuggestion(commentedCode, suggestionBlock.textContent.replace(/\n$/, ""));
    diff.append(...suggestionLines.map((suggestionLine) => createSuggestionRow(suggestionLine, language)));
    suggestionBlock.parentElement!.replaceWith(diff);
  });
}

function createSuggestionRow({ kind, text }: SuggestionLine, language: string | undefined): HTMLElement {
  const marker = kind === "added" ? "+" : "-";
  const row = createSpan(`suggestion-line suggestion-${kind}`, marker);
  row.append(language === undefined ? text : createHighlightedSpan(text, language));
  return row;
}
