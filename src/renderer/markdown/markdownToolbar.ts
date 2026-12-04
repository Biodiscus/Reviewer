import type { MarkdownFormat } from "../../common/markdown/markdownFormat.js";
import type { IconName } from "../ui/icon.js";

export interface MarkdownToolbarButton {
  format: MarkdownFormat;
  label: string;
  iconName: IconName;
}

export const MARKDOWN_TOOLBAR_BUTTONS: MarkdownToolbarButton[] = [
  { format: "suggestion", label: "Add a suggestion", iconName: "diff" },
  { format: "heading", label: "Heading", iconName: "heading" },
  { format: "bold", label: "Bold", iconName: "bold" },
  { format: "italic", label: "Italic", iconName: "italic" },
  { format: "quote", label: "Quote", iconName: "quote" },
  { format: "code", label: "Code", iconName: "code" },
  { format: "link", label: "Link", iconName: "link" },
  { format: "bulletList", label: "Bulleted list", iconName: "list" },
];
