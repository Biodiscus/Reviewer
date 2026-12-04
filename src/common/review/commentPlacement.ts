import type { DiffLine } from "../reviewerApi";
import type { CommentTarget } from "./reviewComments.js";
import { findLastCommentedRowIndex } from "./suggestion.js";

export interface PlacedTargets {
  targetsByRow: Map<number, CommentTarget[]>;
  unplacedTargets: CommentTarget[];
}

export function placeTargetsByRow(shownLines: DiffLine[], lineTargets: CommentTarget[]): PlacedTargets {
  const targetsByRow = new Map<number, CommentTarget[]>();
  const unplacedTargets: CommentTarget[] = [];
  for (const target of lineTargets) {
    const rowIndex = findLastCommentedRowIndex(shownLines, target.line!);
    if (rowIndex < 0) {
      unplacedTargets.push(target);
      continue;
    }
    targetsByRow.set(rowIndex, [...(targetsByRow.get(rowIndex) ?? []), target]);
  }
  return { targetsByRow, unplacedTargets };
}
