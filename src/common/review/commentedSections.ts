import type { CommentedLine } from "./reviewComments.js";
import type { DiffLine } from "../reviewerApi";

const CONTEXT_LINES_AROUND_COMMENT = 3;
const SECTION_SEPARATOR: DiffLine = { kind: "hunk", text: "@@" };

export function isCommentedContextLine(diffLine: DiffLine, commentedContextLines: CommentedLine[]): boolean {
  return (
    diffLine.kind === "context" &&
    commentedContextLines.some(
      ({ startNumber, endNumber }) => diffLine.newLineNumber! >= startNumber && diffLine.newLineNumber! <= endNumber,
    )
  );
}

// Adds the code around comments on unchanged lines, which the diff itself does not show
export function showCommentedSections(
  diffLines: DiffLine[],
  fullDiffLines: DiffLine[],
  commentedContextLines: CommentedLine[],
): DiffLine[] {
  if (commentedContextLines.length === 0) {
    return diffLines;
  }
  const fullCodeLines = fullDiffLines.filter(isCodeLine);
  const diffLineKeys = new Set(diffLines.filter(isCodeLine).map(createLineKey));
  const commentedIndexes = fullCodeLines.flatMap((codeLine, index) =>
    isCommentedContextLine(codeLine, commentedContextLines) ? [index] : [],
  );
  const isNearComment = (index: number) =>
    commentedIndexes.some((commentedIndex) => Math.abs(commentedIndex - index) <= CONTEXT_LINES_AROUND_COMMENT);

  const sectionLines: DiffLine[] = [];
  let previousIndex = -1;
  fullCodeLines.forEach((codeLine, index) => {
    if (!diffLineKeys.has(createLineKey(codeLine)) && !isNearComment(index)) {
      return;
    }
    const startsNewSection = sectionLines.length === 0 || index !== previousIndex + 1;
    if (startsNewSection) {
      sectionLines.push(SECTION_SEPARATOR);
    }
    sectionLines.push(codeLine);
    previousIndex = index;
  });
  return sectionLines;
}

function isCodeLine(diffLine: DiffLine): boolean {
  return diffLine.oldLineNumber !== undefined || diffLine.newLineNumber !== undefined;
}

function createLineKey(diffLine: DiffLine): string {
  return `${diffLine.oldLineNumber}:${diffLine.newLineNumber}`;
}
