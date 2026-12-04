import type { DiffLine, DiffLineKind } from "./reviewerApi";

const HUNK_MARKER = "@@";
const ADDED_MARKER = "+";
const REMOVED_MARKER = "-";

export function parseDiff(diff: string): DiffLine[] {
  const lines = diff.split("\n");
  const endsWithNewline = lines.at(-1) === "";
  if (endsWithNewline) {
    lines.pop();
  }

  let isInsideHunk = false;
  return lines.map((text) => {
    if (text.startsWith(HUNK_MARKER)) {
      isInsideHunk = true;
    }
    return { kind: classifyLine(text, isInsideHunk), text };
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
