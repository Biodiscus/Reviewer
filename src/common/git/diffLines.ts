import type { DiffLine, DiffLineKind } from "../reviewerApi";

const HUNK_MARKER = "@@";
const ADDED_MARKER = "+";
const REMOVED_MARKER = "-";
const NO_NEWLINE_MARKER = "\\";
const HUNK_START_PATTERN = /^@@ -(\d+)(?:,\d+)? \+(\d+)/;

export function parseDiff(diff: string): DiffLine[] {
  const lines = diff.split("\n");
  const endsWithNewline = lines.at(-1) === "";
  if (endsWithNewline) {
    lines.pop();
  }

  let isInsideHunk = false;
  let nextOldLineNumber = 0;
  let nextNewLineNumber = 0;

  return lines.map((text) => {
    const hunkStart = HUNK_START_PATTERN.exec(text);
    if (hunkStart) {
      isInsideHunk = true;
      nextOldLineNumber = Number(hunkStart[1]);
      nextNewLineNumber = Number(hunkStart[2]);
    }

    const kind = classifyLine(text, isInsideHunk);
    if (kind === "removed") {
      return { kind, text, oldLineNumber: nextOldLineNumber++ };
    }
    if (kind === "added") {
      return { kind, text, newLineNumber: nextNewLineNumber++ };
    }
    const isNote = text.startsWith(NO_NEWLINE_MARKER);
    if (kind === "context" && !isNote) {
      return { kind, text, oldLineNumber: nextOldLineNumber++, newLineNumber: nextNewLineNumber++ };
    }
    return { kind, text };
  });
}

function classifyLine(text: string, isInsideHunk: boolean): DiffLineKind {
  if (text.startsWith(HUNK_MARKER)) {
    return "hunk";
  }
  // Before the first hunk, "---" and "+++" are file headers, not removed or added lines
  if (!isInsideHunk) {
    return "header";
  }
  if (text.startsWith(ADDED_MARKER)) {
    return "added";
  }
  if (text.startsWith(REMOVED_MARKER)) {
    return "removed";
  }
  return "context";
}
