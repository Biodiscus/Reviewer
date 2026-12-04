import type { ChangedFile } from "./reviewerApi";

const STATUS_LENGTH = 2;
const PATH_START = 3;

export function parseGitStatus(porcelainOutput: string): ChangedFile[] {
  const fields = porcelainOutput.split("\0").filter((field) => field !== "");
  const changedFiles: ChangedFile[] = [];

  for (let index = 0; index < fields.length; index++) {
    const status = fields[index].slice(0, STATUS_LENGTH);
    changedFiles.push({ status, path: fields[index].slice(PATH_START) });

    const isRenameOrCopy = status.includes("R") || status.includes("C");
    if (isRenameOrCopy) {
      index++; // git follows a rename with a separate field holding the old path
    }
  }
  return changedFiles;
}
