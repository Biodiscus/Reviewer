export interface TextSelection {
  text: string;
  selectionStart: number;
  selectionEnd: number;
}

interface LineRange {
  start: number;
  end: number;
}

export function pasteAsContext(current: TextSelection, pastedText: string): TextSelection {
  return insertOnOwnLines(current, `\`\`\`\n${pastedText.trimEnd()}\n\`\`\``);
}

export function pasteImageLink(current: TextSelection, imagePath: string): TextSelection {
  return insertOnOwnLines(current, `![pasted image](${imagePath})`);
}

function insertOnOwnLines(current: TextSelection, content: string): TextSelection {
  const { text, selectionStart, selectionEnd } = current;
  const textBefore = text.slice(0, selectionStart);
  const startsOnNewLine = textBefore === "" || textBefore.endsWith("\n");
  const insertedText = `${startsOnNewLine ? "" : "\n"}${content}\n`;
  const cursor = selectionStart + insertedText.length;

  return {
    text: textBefore + insertedText + text.slice(selectionEnd),
    selectionStart: cursor,
    selectionEnd: cursor,
  };
}

export function addSuggestion(current: TextSelection, commentedCode: string[]): TextSelection {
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
