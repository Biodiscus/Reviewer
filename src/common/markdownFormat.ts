export type MarkdownFormat =
  | "heading"
  | "bold"
  | "italic"
  | "quote"
  | "code"
  | "link"
  | "bulletList"
  | "suggestion";

export interface TextSelection {
  text: string;
  selectionStart: number;
  selectionEnd: number;
}

interface LineRange {
  start: number;
  end: number;
}

export function applyFormat(current: TextSelection, format: MarkdownFormat, commentedCode: string[]): TextSelection {
  switch (format) {
    case "heading":
      return prefixLines(current, "### ");
    case "bold":
      return wrapSelection(current, "**", "**");
    case "italic":
      return wrapSelection(current, "_", "_");
    case "quote":
      return prefixLines(current, "> ");
    case "code":
      return wrapSelection(current, "`", "`");
    case "link":
      return wrapSelection(current, "[", "](url)");
    case "bulletList":
      return prefixLines(current, "- ");
    case "suggestion":
      return addSuggestion(current, commentedCode);
  }
}

function addSuggestion(current: TextSelection, commentedCode: string[]): TextSelection {
  if (commentedCode.length === 0) {
    return wrapLines(current, "```suggestion\n", "\n```");
  }

  const { text } = current;
  const { start } = findSelectedLines(current);
  const opening = "```suggestion\n";
  const code = commentedCode.join("\n");

  return {
    text: text.slice(0, start) + opening + code + "\n```\n" + text.slice(start),
    selectionStart: start + opening.length,
    selectionEnd: start + opening.length + code.length,
  };
}

function wrapSelection(current: TextSelection, before: string, after: string): TextSelection {
  const { text, selectionStart, selectionEnd } = current;
  const selectedText = text.slice(selectionStart, selectionEnd);

  return {
    text: text.slice(0, selectionStart) + before + selectedText + after + text.slice(selectionEnd),
    selectionStart: selectionStart + before.length,
    selectionEnd: selectionEnd + before.length,
  };
}

function prefixLines(current: TextSelection, prefix: string): TextSelection {
  const { text } = current;
  const { start, end } = findSelectedLines(current);
  const prefixedLines = text
    .slice(start, end)
    .split("\n")
    .map((line) => prefix + line)
    .join("\n");

  return {
    text: text.slice(0, start) + prefixedLines + text.slice(end),
    selectionStart: start,
    selectionEnd: start + prefixedLines.length,
  };
}

function wrapLines(current: TextSelection, before: string, after: string): TextSelection {
  const { text } = current;
  const { start, end } = findSelectedLines(current);

  return {
    text: text.slice(0, start) + before + text.slice(start, end) + after + text.slice(end),
    selectionStart: start + before.length,
    selectionEnd: end + before.length,
  };
}

function findSelectedLines({ text, selectionStart, selectionEnd }: TextSelection): LineRange {
  const start = text.slice(0, selectionStart).lastIndexOf("\n") + 1;
  const nextLineBreak = text.indexOf("\n", selectionEnd);
  const end = nextLineBreak === -1 ? text.length : nextLineBreak;
  return { start, end };
}
