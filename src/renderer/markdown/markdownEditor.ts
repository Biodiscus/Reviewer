import { applyFormat, type MarkdownFormat } from "../../common/markdown/markdownFormat.js";
import { createIconButton } from "../ui/icon.js";
import { MARKDOWN_TOOLBAR_BUTTONS } from "./markdownToolbar.js";
import { createMarkdownView, renderMarkdown } from "./markdownView.js";

const EMPTY_PREVIEW_TEXT = "Nothing to preview";

export interface MarkdownEditor {
  element: HTMLElement;
  textarea: HTMLTextAreaElement;
  showWriteTab: () => void;
}

export function createMarkdownEditor(commentedCode: string[], commentedLanguage: string | undefined): MarkdownEditor {
  const textarea = document.createElement("textarea");

  const preview = createMarkdownView();
  preview.classList.add("markdown-preview");
  preview.hidden = true;

  const writeTab = createTab("Write");
  const reviewTab = createTab("Review");

  const toolbar = document.createElement("div");
  toolbar.className = "markdown-toolbar";
  toolbar.append(...MARKDOWN_TOOLBAR_BUTTONS.map(({ format, label, iconName }) => {
    const button = createIconButton(iconName, label);
    button.addEventListener("click", () => formatSelection(textarea, format, commentedCode));
    return button;
  }));

  const header = document.createElement("div");
  header.className = "markdown-editor-header";
  header.append(writeTab, reviewTab, toolbar);

  const showWriteTab = () => {
    selectTab(writeTab, reviewTab);
    textarea.hidden = false;
    toolbar.hidden = false;
    preview.hidden = true;
  };

  const showReviewTab = async () => {
    selectTab(reviewTab, writeTab);
    const markdown = textarea.value.trim() === "" ? EMPTY_PREVIEW_TEXT : textarea.value;
    const isRendering = renderMarkdown(preview, markdown, commentedCode, commentedLanguage);
    textarea.hidden = true;
    toolbar.hidden = true;
    preview.hidden = false;
    await isRendering;
  };

  writeTab.addEventListener("click", () => {
    showWriteTab();
    textarea.focus();
  });
  reviewTab.addEventListener("click", showReviewTab);
  showWriteTab();

  const body = document.createElement("div");
  body.className = "markdown-editor-body";
  body.append(textarea, preview);

  const element = document.createElement("div");
  element.className = "markdown-editor";
  element.append(header, body);

  return { element, textarea, showWriteTab };
}

function createTab(label: string): HTMLButtonElement {
  const tab = document.createElement("button");
  tab.setAttribute("role", "tab");
  tab.textContent = label;
  return tab;
}

function selectTab(selectedTab: HTMLElement, otherTab: HTMLElement): void {
  selectedTab.setAttribute("aria-selected", "true");
  otherTab.setAttribute("aria-selected", "false");
}

function formatSelection(textarea: HTMLTextAreaElement, format: MarkdownFormat, commentedCode: string[]): void {
  const { value, selectionStart, selectionEnd } = textarea;
  const formatted = applyFormat({ text: value, selectionStart, selectionEnd }, format, commentedCode);
  textarea.value = formatted.text;
  textarea.setSelectionRange(formatted.selectionStart, formatted.selectionEnd);
  textarea.focus();
}
