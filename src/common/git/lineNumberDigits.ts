import type { DiffLine } from "../reviewerApi";

export function countLineNumberDigits(diffLines: DiffLine[]): number {
  const lineNumbers = diffLines.flatMap((diffLine) => [diffLine.oldLineNumber ?? 0, diffLine.newLineNumber ?? 0]);
  return String(Math.max(0, ...lineNumbers)).length;
}
