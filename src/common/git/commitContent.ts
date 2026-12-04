import type { DiffLine } from "../reviewerApi";

export function showFileContent(diffLines: DiffLine[]): DiffLine[] {
  return diffLines
    .filter((diffLine) => diffLine.kind !== "removed")
    .map((diffLine) => (diffLine.kind === "added" ? { ...diffLine, kind: "context", text: ` ${diffLine.text.slice(1)}` } : diffLine));
}
