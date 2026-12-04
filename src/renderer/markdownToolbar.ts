import type { MarkdownFormat } from "../common/markdownFormat.js";

export interface MarkdownToolbarButton {
  format: MarkdownFormat;
  label: string;
  iconPath: string;
}

export const MARKDOWN_TOOLBAR_BUTTONS: MarkdownToolbarButton[] = [
  { format: "suggestion", label: "Add a suggestion", iconPath: "M2 2h12v12H2ZM3.5 3.5v9h9v-9ZM7.5 4.25h1v1.5H10v1H8.5v1.5h-1v-1.5H6v-1h1.5ZM6 9.75h4v1H6Z" },
  { format: "heading", label: "Heading", iconPath: "M2 2h2v5h8V2h2v12h-2V9H4v5H2Z" },
  { format: "bold", label: "Bold", iconPath: "M3 2h5.5a3 3 0 0 1 0 6a3 3 0 0 1 0 6H3ZM5 4v2h3.5a1 1 0 0 0 0-2ZM5 10v2h3.5a1 1 0 0 0 0-2Z" },
  { format: "italic", label: "Italic", iconPath: "M8 2h6v2h-2l-2.6 8H11v2H5v-2h2.4L10 4H8Z" },
  { format: "quote", label: "Quote", iconPath: "M2 3h2v10H2ZM6 4h8v2H6ZM6 10h8v2H6Z" },
  { format: "code", label: "Code", iconPath: "M5 3.5L.8 8L5 12.5L6.1 11.4L3 8L6.1 4.6ZM11 3.5L15.2 8L11 12.5L9.9 11.4L13 8L9.9 4.6Z" },
  { format: "link", label: "Link", iconPath: "M6 5H3a3 3 0 0 0 0 6h3v-1.5H3a1.5 1.5 0 0 1 0-3h3ZM10 5h3a3 3 0 0 1 0 6h-3v-1.5h3a1.5 1.5 0 0 0 0-3h-3ZM5 7.25h6v1.5H5Z" },
  { format: "bulletList", label: "Bulleted list", iconPath: "M2 3h2v2H2ZM6 3h8v2H6ZM2 7h2v2H2ZM6 7h8v2H6ZM2 11h2v2H2ZM6 11h8v2H6Z" },
];
