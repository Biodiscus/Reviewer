import { findDeletedPaths, findFileEdits, type FileEdit } from "../../common/review/fileEdits.js";
import { diffSuggestion, type SuggestionLine } from "../../common/review/suggestion.js";
import { createSpan } from "../ui/dom.js";
import { joinClasses } from "../ui/classNames.js";
import {
  createHighlightedBlock,
  createHighlightedSpan,
  findLanguage,
  isKnownLanguage,
  loadLanguage,
  loadLanguageForPath,
} from "../review/syntaxHighlight.js";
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
  await showFileEditsAsDiff(view, markdown);
  showFileDeletionsAsDiff(view, markdown);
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

async function showFileEditsAsDiff(view: HTMLElement, markdown: string): Promise<void> {
  const editBlocks = [...view.querySelectorAll("code.language-edit")];
  const fileEdits = findFileEdits(markdown);
  const isEveryBlockAnEdit = editBlocks.length === fileEdits.length;
  if (!isEveryBlockAnEdit) {
    return;
  }
  await Promise.all(fileEdits.map(({ path }) => loadLanguageForPath(path)));
  editBlocks.forEach((editBlock, index) => {
    editBlock.parentElement!.replaceWith(createFileEditDiff(fileEdits[index]));
  });
}

function showFileDeletionsAsDiff(view: HTMLElement, markdown: string): void {
  const deleteBlocks = [...view.querySelectorAll("code.language-delete")];
  const deletedPaths = findDeletedPaths(markdown);
  const isEveryBlockADeletion = deleteBlocks.length === deletedPaths.length;
  if (!isEveryBlockADeletion) {
    return;
  }
  deleteBlocks.forEach((deleteBlock, index) => {
    deleteBlock.parentElement!.replaceWith(createFileDeletionDiff(deletedPaths[index]));
  });
}

function createFileDeletionDiff(path: string): HTMLElement {
  const diff = document.createElement("div");
  diff.className = "suggestion-diff";
  diff.append(createSpan("file-edit-path", "Delete file"), createSuggestionRow({ kind: "removed", text: path }, undefined));
  return diff;
}

function createFileEditDiff({ path, oldText, newText }: FileEdit): HTMLElement {
  const language = findLanguage(path);
  const oldLines = oldText === "" ? [] : oldText.split("\n");
  const diff = document.createElement("div");
  diff.className = "suggestion-diff";
  diff.append(createSpan("file-edit-path", path));
  diff.append(...diffSuggestion(oldLines, newText).map((suggestionLine) => createSuggestionRow(suggestionLine, language)));
  return diff;
}

function createSuggestionRow({ kind, text }: SuggestionLine, language: string | undefined): HTMLElement {
  const marker = kind === "added" ? "+" : "-";
  const row = createSpan(`suggestion-line suggestion-${kind}`, marker);
  row.append(language === undefined ? text : createHighlightedSpan(text, language));
  return row;
}
