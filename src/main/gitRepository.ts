import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { parseGitStatus } from "../common/gitStatus";
import type { ChangedFile } from "../common/reviewerApi";

const execFileAsync = promisify(execFile);

export class GitRepository {
  constructor(private readonly directory: string) {}

  async listChangedFiles(): Promise<ChangedFile[]> {
    const { stdout } = await execFileAsync("git", ["status", "--porcelain=v1", "-z", "--untracked-files=all"], {
      cwd: this.directory,
    });
    return parseGitStatus(stdout);
  }
}
