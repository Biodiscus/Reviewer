import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { parseGitStatus } from "../common/gitStatus";
import type { ChangedFile } from "../common/reviewerApi";

const execFileAsync = promisify(execFile);

const UNTRACKED_STATUS = "??";
const DIFFERENCES_FOUND_EXIT_CODE = 1;

export class GitRepository {
  constructor(private readonly directory: string) {}

  async listChangedFiles(): Promise<ChangedFile[]> {
    const output = await this.runGit(this.directory, ["status", "--porcelain=v1", "-z", "--untracked-files=all"]);
    return parseGitStatus(output);
  }

  async resolveFilePath(changedFile: ChangedFile): Promise<string> {
    return path.join(await this.findRoot(), changedFile.path);
  }

  async getFileDiff(changedFile: ChangedFile): Promise<string> {
    const root = await this.findRoot();
    if (changedFile.status === UNTRACKED_STATUS) {
      return this.runGitDiffNoIndex(root, changedFile.path);
    }
    return this.runGit(root, ["diff", "HEAD", "--", changedFile.path]);
  }

  private async findRoot(): Promise<string> {
    return (await this.runGit(this.directory, ["rev-parse", "--show-toplevel"])).trim();
  }

  private async runGitDiffNoIndex(root: string, untrackedPath: string): Promise<string> {
    try {
      return await this.runGit(root, ["diff", "--no-index", "--", "/dev/null", untrackedPath]);
    } catch (error) {
      // "git diff --no-index" exits with 1 when it finds differences, which is the normal result here
      const exitCode = (error as { code?: number }).code;
      if (exitCode === DIFFERENCES_FOUND_EXIT_CODE) {
        return (error as { stdout: string }).stdout;
      }
      throw error;
    }
  }

  private async runGit(workingDirectory: string, args: string[]): Promise<string> {
    // Without this git rewrites .git/index while reading, which the project watcher would see as a change
    const { stdout } = await execFileAsync("git", ["--no-optional-locks", ...args], { cwd: workingDirectory });
    return stdout;
  }
}
