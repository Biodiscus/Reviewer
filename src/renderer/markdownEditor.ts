import { applyFormat, type MarkdownFormat } from "../common/markdownFormat.js";
import { createIconButton } from "./icon.js";
import { MARKDOWN_TOOLBAR_BUTTONS } from "./markdownToolbar.js";
import { Marked } from "./vendor/marked.js";

const EMPTY_PREVIEW_TEXT = "Nothing to preview";

// Raw HTML typed in a comment is shown as text instead of being rendered.
const markdownRenderer = new Marked({
  breaks: true,
  renderer: { html: ({ text }) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;") },
});

export interface MarkdownEditor {
  element: HTMLElement;
  textarea: HTMLTextAreaElement;
  showWriteTab: () => void;
}

export function createMarkdownEditor(): MarkdownEditor {
  const textarea = document.createElement("textarea");

  const preview = document.createElement("div");
  preview.className = "markdown-preview";
  preview.hidden = true;
  preview.addEventListener("click", (event) => event.preventDefault());

  const writeTab = createTab("Write");
  const reviewTab = createTab("Review");

  const toolbar = document.createElement("div");
  toolbar.className = "markdown-toolbar";
  toolbar.append(...MARKDOWN_TOOLBAR_BUTTONS.map(({ format, label, iconPath }) => {
    const button = createIconButton(iconPath, label);
    button.addEventListener("click", () => formatSelection(textarea, format));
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

  const showReviewTab = () => {
    selectTab(reviewTab, writeTab);
    preview.innerHTML = markdownRenderer.parse(textarea.value, { async: false }) || EMPTY_PREVIEW_TEXT;
    textarea.hidden = true;
    toolbar.hidden = true;
    preview.hidden = false;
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

function formatSelection(textarea: HTMLTextAreaElement, format: MarkdownFormat): void {
  const { value, selectionStart, selectionEnd } = textarea;
  const formatted = applyFormat({ text: value, selectionStart, selectionEnd }, format);
  textarea.value = formatted.text;
  textarea.setSelectionRange(formatted.selectionStart, formatted.selectionEnd);
  textarea.focus();
}
