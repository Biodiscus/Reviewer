import type { DiffLine, Settings } from "../../common/reviewerApi";
import { countLineNumberDigits } from "../../common/git/lineNumberDigits.js";
import type { CommentTarget } from "../../common/review/reviewComments.js";
import { createRange, isSingleKind, splitIntoRuns, toCommentedLine, type RowRange } from "../../common/review/diffSelection.js";
import { GENERIC_MONOSPACE, toCssFontFamily } from "../../common/settings/fontFamily.js";
import { h, Fragment, useEffect, useRef, useState } from "../vendor/preact.js";
import { HighlightedCode } from "../review/highlightedCode.js";
import { useHighlightLanguage } from "../review/useHighlightLanguage.js";
import { joinClasses } from "../ui/classNames.js";
import { IconButton } from "../ui/iconButton.js";
import { useIsNearViewport } from "../ui/useIsNearViewport.js";
import { FileComment } from "./fileComment.js";
import type { ProjectModel } from "./projectModel.js";

const DIFF_MARKER_LENGTH = 1;

interface RowSelection {
  anchorRow: number;
  range: RowRange | undefined;
}

interface DiffViewProps {
  model: ProjectModel;
  diffLines: DiffLine[];
  path: string;
  targetsByRow: ReadonlyMap<number, CommentTarget[]>;
  isReadOnly?: boolean;
}

export function DiffView({ model, diffLines, path, targetsByRow, isReadOnly = false }: DiffViewProps) {
  const diffRef = useRef<HTMLDivElement>(null);
  const isNearViewport = useIsNearViewport(diffRef);
  const highlightLanguage = useHighlightLanguage(path);
  const language = isNearViewport ? highlightLanguage : undefined;
  const [selection, setSelection] = useState<RowSelection>({ anchorRow: -1, range: undefined });

  // shortcut: a selection survives a change to the lines unless their count changes, upgrade when it points at wrong rows
  useEffect(() => setSelection({ anchorRow: -1, range: undefined }), [diffLines.length]);

  const selectRow = (clickedRow: number, isExtending: boolean) => {
    const range = isExtending && selection.anchorRow >= 0 ? createRange(selection.anchorRow, clickedRow) : undefined;
    if (range && isSingleKind(diffLines, range)) {
      setSelection({ anchorRow: selection.anchorRow, range });
    } else {
      setSelection({ anchorRow: clickedRow, range: { firstRow: clickedRow, lastRow: clickedRow } });
    }
  };

  const commentOnRow = (clickedRow: number) => {
    const { range: selectedRange } = selection;
    const isInsideSelection = selectedRange && clickedRow >= selectedRange.firstRow && clickedRow <= selectedRange.lastRow;
    const range = isInsideSelection ? selectedRange : { firstRow: clickedRow, lastRow: clickedRow };
    model.openEditor({ path, line: toCommentedLine(diffLines, range) });
    setSelection({ ...selection, range: undefined });
  };

  const hasRemovedLines = diffLines.some((diffLine) => diffLine.kind === "removed");
  return (
    <div ref={diffRef} class={joinClasses("diff", !hasRemovedLines && "without-old-numbers")} style={createDiffStyle(model.settings.value, countLineNumberDigits(diffLines))}>
      {splitIntoRuns(diffLines).map((run) => (
        <div class="diff-run">
          {diffLines.slice(run.firstRow, run.lastRow + 1).map((diffLine, offset) => {
            const rowIndex = run.firstRow + offset;
            return (
              <DiffRows
                model={model}
                diffLine={diffLine}
                language={language}
                isCommentable={!isReadOnly && isCodeLine(diffLine)}
                hasOldNumber={hasRemovedLines}
                isSelected={isRowSelected(selection.range, rowIndex)}
                isSelectionStart={selection.range?.firstRow === rowIndex}
                isRunStart={isRunComment(rowIndex === run.firstRow, diffLine, isReadOnly)}
                targets={targetsByRow.get(rowIndex) ?? []}
                onSelectRow={(isExtending) => selectRow(rowIndex, isExtending)}
                onCommentOnRow={() => commentOnRow(rowIndex)}
                onCommentOnRun={() => model.openEditor({ path, line: toCommentedLine(diffLines, run) })}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

interface DiffRowsProps {
  model: ProjectModel;
  diffLine: DiffLine;
  language: string | undefined;
  isCommentable: boolean;
  hasOldNumber: boolean;
  isSelected: boolean;
  isSelectionStart: boolean;
  isRunStart: boolean;
  targets: CommentTarget[];
  onSelectRow: (isExtending: boolean) => void;
  onCommentOnRow: () => void;
  onCommentOnRun: () => void;
}

function DiffRows({ model, diffLine, language, isCommentable, hasOldNumber, isSelected, isSelectionStart, isRunStart, targets, onSelectRow, onCommentOnRow, onCommentOnRun }: DiffRowsProps) {
  const isUnchanged = diffLine.kind === "context";
  const selectOnClick = (event: MouseEvent) => onSelectRow(event.shiftKey);
  return (
    <>
      <div class={joinClasses("diff-line", `diff-${diffLine.kind}`, isSelected && "selected")}>
        {hasOldNumber && (
          <span class="line-number" onClick={isCommentable ? selectOnClick : undefined}>
            {isUnchanged ? "" : (diffLine.oldLineNumber ?? "")}
          </span>
        )}
        <span class="line-number" onClick={isCommentable ? selectOnClick : undefined}>
          {diffLine.newLineNumber ?? ""}
        </span>
        <LineText diffLine={diffLine} language={language} />
        {isCommentable && (
          <IconButton
            name="messageSquare"
            label="Comment on this line"
            class="line-comment-button"
            onClick={(event) => {
              event.stopPropagation();
              onCommentOnRow();
            }}
          />
        )}
        {isRunStart && !isSelectionStart && (
          <IconButton
            name="messageSquare"
            label="Comment on this section"
            class="run-comment-button"
            onClick={onCommentOnRun}
          />
        )}
        {isSelectionStart && (
          <IconButton
            name="messageSquare"
            label="Comment on the selected lines"
            class="selection-comment-button"
            onClick={onCommentOnRow}
          />
        )}
      </div>
      {targets.map((target) => (
        <FileComment model={model} target={target} />
      ))}
    </>
  );
}

function LineText({ diffLine, language }: { diffLine: DiffLine; language: string | undefined }) {
  if (!isCodeLine(diffLine)) {
    return <span class="line-text">{diffLine.text}</span>;
  }
  const marker = diffLine.text.slice(0, DIFF_MARKER_LENGTH);
  const code = diffLine.text.slice(DIFF_MARKER_LENGTH);
  return (
    <span class="line-text">
      <span class="diff-marker">{marker}</span>
      {language === undefined ? code : <HighlightedCode code={code} language={language} />}
    </span>
  );
}

function createDiffStyle(settings: Settings, lineNumberDigits: number) {
  return {
    "--line-number-digits": String(lineNumberDigits),
    fontSize: `${settings.diffFontSize}px`,
    tabSize: String(settings.tabSize),
    fontFamily: `${toCssFontFamily(settings.diffFontFamily)}, ${GENERIC_MONOSPACE}`,
    fontVariantLigatures: settings.showFontLigatures ? "normal" : "none",
  };
}

function isRowSelected(range: RowRange | undefined, rowIndex: number): boolean {
  return range !== undefined && rowIndex >= range.firstRow && rowIndex <= range.lastRow;
}

function isRunComment(isFirstRowOfRun: boolean, diffLine: DiffLine, isReadOnly: boolean): boolean {
  const isChanged = diffLine.kind === "added" || diffLine.kind === "removed";
  return isFirstRowOfRun && isChanged && !isReadOnly;
}

function isCodeLine(diffLine: DiffLine): boolean {
  return diffLine.oldLineNumber !== undefined || diffLine.newLineNumber !== undefined;
}
