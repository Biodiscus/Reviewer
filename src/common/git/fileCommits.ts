import type { FileCommit } from "../reviewerApi";

const SHORT_COMMIT_ID_LENGTH = 7;

export function parseFileCommits(logOutput: string): FileCommit[] {
  return logOutput
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => {
      const separatorIndex = line.indexOf(" ");
      const id = line.slice(0, separatorIndex);
      return { id, shortId: id.slice(0, SHORT_COMMIT_ID_LENGTH), message: line.slice(separatorIndex + 1) };
    });
}
