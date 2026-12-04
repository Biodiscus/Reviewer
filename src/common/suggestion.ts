import type { CommentedLine } from "./reviewComments";
import type { DiffLine } from "./reviewerApi";

const DIFF_MARKER_LENGTH = 1;

export interface SuggestionLine {
  kind: "removed" | "added";
  text: string;
}

export function findCommentedCode(diffLines: DiffLine[], commentedLine: CommentedLine): string[] {
  const { kind, startNumber, endNumber } = commentedLine;
  return diffLines
    .filter((diffLine) => {
      const lineNumber = kind === "added" ? diffLine.newLineNumber : diffLine.oldLineNumber;
      return diffLine.kind === kind && lineNumber! >= startNumber && lineNumber! <= endNumber;
    })
    .map((diffLine) => diffLine.text.slice(DIFF_MARKER_LENGTH));
}

export function findLastCommentedRowIndex(diffLines: DiffLine[], commentedLine: CommentedLine): number {
  return diffLines.findIndex((diffLine) => {
    const lineNumber = commentedLine.kind === "added" ? diffLine.newLineNumber : diffLine.oldLineNumber;
    return diffLine.kind === commentedLine.kind && lineNumber === commentedLine.endNumber;
  });
}

export function diffSuggestion(commentedCode: string[], suggestedCode: string): SuggestionLine[] {
  const suggestedLines = suggestedCode === "" ? [] : suggestedCode.split("\n");
  return [
    ...commentedCode.map((text): SuggestionLine => ({ kind: "removed", text })),
    ...suggestedLines.map((text): SuggestionLine => ({ kind: "added", text })),
  ];
}
