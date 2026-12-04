import type { DiffLine } from "../../common/reviewerApi";
import type { CommentedLine, CommentTarget } from "../../common/reviewComments.js";
import { createSpan } from "../dom.js";
import { createIconButton } from "../icon.js";
import { createHighlightedSpan, findLanguage } from "../syntaxHighlight.js";
import type { FileCommentControls } from "./fileComment.js";

const DIFF_MARKER_LENGTH = 1;

interface RowRange {
  firstRow: number;
  lastRow: number;
}

type GetCommentControls = (target: CommentTarget) => FileCommentControls;

export function createDiffView(
  diffLines: DiffLine[],
  path: string,
  getCommentControls: GetCommentControls,
): HTMLElement {
  const language = findLanguage(path);
  const rows = diffLines.map((diffLine) => createRow(diffLine, language));
  let anchorRow = -1;
  let selection: RowRange | undefined;

  const selectionCommentButton = createIconButton("messageSquare", "Comment on the selected lines");
  selectionCommentButton.className = "selection-comment-button";
  selectionCommentButton.addEventListener("click", () => commentOnRow(selection!.lastRow));

  const showSelection = () => {
    rows.forEach((row, index) => {
      const isSelected = selection !== undefined && index >= selection.firstRow && index <= selection.lastRow;
      row.classList.toggle("selected", isSelected);
    });
    if (selection) {
      rows[selection.lastRow].append(selectionCommentButton);
    } else {
      selectionCommentButton.remove();
    }
  };

  const selectRow = (clickedRow: number, isExtending: boolean) => {
    const range = isExtending && anchorRow >= 0 ? createRange(anchorRow, clickedRow) : undefined;
    if (range && isSingleKind(diffLines, range)) {
      selection = range;
    } else {
      anchorRow = clickedRow;
      selection = { firstRow: clickedRow, lastRow: clickedRow };
    }
    showSelection();
  };

  const commentOnRow = (clickedRow: number) => {
    const isInsideSelection = selection && clickedRow >= selection.firstRow && clickedRow <= selection.lastRow;
    const range = isInsideSelection ? selection! : { firstRow: clickedRow, lastRow: clickedRow };
    const commentControls = getCommentControls({ path, line: toCommentedLine(diffLines, range) });
    if (!commentControls.commentPanel.isConnected) {
      rows[range.lastRow].after(commentControls.commentPanel);
    }
    commentControls.openEditor();
    selection = undefined;
    showSelection();
  };

  diffLines.forEach((diffLine, index) => {
    if (diffLine.kind !== "added" && diffLine.kind !== "removed") {
      return;
    }
    const commentButton = createIconButton("messageSquare", "Comment on this line");
    commentButton.className = "line-comment-button";
    commentButton.addEventListener("click", (event) => {
      event.stopPropagation();
      commentOnRow(index);
    });
    rows[index].append(commentButton);
    const lineNumbers = rows[index].querySelectorAll(".line-number");
    lineNumbers.forEach((lineNumber) =>
      lineNumber.addEventListener("click", (event) => selectRow(index, (event as MouseEvent).shiftKey)),
    );
  });

  const diff = document.createElement("div");
  diff.className = "diff";
  diff.append(...rows);
  return diff;
}

export function createReadOnlyDiffView(diffLines: DiffLine[], path: string): HTMLElement {
  const language = findLanguage(path);
  const diff = document.createElement("div");
  diff.className = "diff";
  diff.append(...diffLines.map((diffLine) => createRow(diffLine, language)));
  return diff;
}

function createRange(firstClickedRow: number, secondClickedRow: number): RowRange {
  return {
    firstRow: Math.min(firstClickedRow, secondClickedRow),
    lastRow: Math.max(firstClickedRow, secondClickedRow),
  };
}

function isSingleKind(diffLines: DiffLine[], range: RowRange): boolean {
  const rangeLines = diffLines.slice(range.firstRow, range.lastRow + 1);
  return rangeLines.every((diffLine) => diffLine.kind === rangeLines[0].kind);
}

function toCommentedLine(diffLines: DiffLine[], range: RowRange): CommentedLine {
  const firstLine = diffLines[range.firstRow];
  const lastLine = diffLines[range.lastRow];
  if (firstLine.kind === "added") {
    return { kind: "added", startNumber: firstLine.newLineNumber!, endNumber: lastLine.newLineNumber! };
  }
  return { kind: "removed", startNumber: firstLine.oldLineNumber!, endNumber: lastLine.oldLineNumber! };
}

function createRow(diffLine: DiffLine, language: string | undefined): HTMLElement {
  const oldLineNumber = createSpan("line-number", diffLine.oldLineNumber?.toString() ?? "");
  const newLineNumber = createSpan("line-number", diffLine.newLineNumber?.toString() ?? "");
  const text = createLineText(diffLine, language);

  const row = document.createElement("div");
  row.className = `diff-line diff-${diffLine.kind}`;
  row.append(oldLineNumber, newLineNumber, text);
  return row;
}

function createLineText(diffLine: DiffLine, language: string | undefined): HTMLElement {
  const isCodeLine = diffLine.oldLineNumber !== undefined || diffLine.newLineNumber !== undefined;
  if (!isCodeLine) {
    return createSpan("line-text", diffLine.text);
  }

  const marker = diffLine.text.slice(0, DIFF_MARKER_LENGTH);
  const code = diffLine.text.slice(DIFF_MARKER_LENGTH);
  const text = createSpan("line-text", "");
  text.append(createSpan("diff-marker", marker), language === undefined ? code : createHighlightedSpan(code, language));
  return text;
}
