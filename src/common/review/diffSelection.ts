import type { DiffLine } from "../reviewerApi";
import type { CommentedLine } from "./reviewComments.js";

export interface RowRange {
  firstRow: number;
  lastRow: number;
}

export function createRange(firstClickedRow: number, secondClickedRow: number): RowRange {
  return {
    firstRow: Math.min(firstClickedRow, secondClickedRow),
    lastRow: Math.max(firstClickedRow, secondClickedRow),
  };
}

export function isSingleKind(diffLines: DiffLine[], range: RowRange): boolean {
  const rangeLines = diffLines.slice(range.firstRow, range.lastRow + 1);
  return rangeLines.every((diffLine) => diffLine.kind === rangeLines[0].kind);
}

export function toCommentedLine(diffLines: DiffLine[], range: RowRange): CommentedLine {
  const firstLine = diffLines[range.firstRow];
  const lastLine = diffLines[range.lastRow];
  if (firstLine.kind === "removed") {
    return { kind: "removed", startNumber: firstLine.oldLineNumber!, endNumber: lastLine.oldLineNumber! };
  }
  const kind = firstLine.kind === "added" ? "added" : "context";
  return { kind, startNumber: firstLine.newLineNumber!, endNumber: lastLine.newLineNumber! };
}
