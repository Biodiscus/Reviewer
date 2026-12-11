import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { parseFileCommits } from "../../common/git/fileCommits";
import { parseGitStatus } from "../../common/git/gitStatus";
import type { ChangedFile, FileCommit } from "../../common/reviewerApi";

const execFileAsync = promisify(execFile);

const UNTRACKED_STATUS = "??";
const DIFFERENCES_FOUND_EXIT_CODE = 1;
// The 1 MB default makes the diff of a big generated file fail
const MAX_GIT_OUTPUT_BYTES = 256 * 1024 * 1024;
const FULL_FILE_CONTEXT_ARGUMENT = "--unified=1000000";

export class GitRepository {
  constructor(private readonly directory: string) {}

  async listChangedFiles(): Promise<ChangedFile[]> {
    const output = await this.runGit(this.directory, ["status", "--porcelain=v1", "-z", "--untracked-files=all"]);
    return parseGitStatus(output);
  }

  async listChangedFile(absolutePath: string): Promise<ChangedFile[]> {
    const relativePath = path.relative(await this.findRoot(), absolutePath);
    const changedFiles = await this.listChangedFiles();
    return changedFiles.filter((changedFile) => changedFile.path === relativePath);
  }

  async resolveFilePath(changedFile: ChangedFile): Promise<string> {
    return path.join(await this.findRoot(), changedFile.path);
  }

  async getFileDiff(changedFile: ChangedFile): Promise<string> {
    return this.diffFile(changedFile, []);
  }

  async getFullFileDiff(changedFile: ChangedFile): Promise<string> {
    return this.diffFile(changedFile, [FULL_FILE_CONTEXT_ARGUMENT]);
  }

  async listFileCommits(changedFile: ChangedFile): Promise<FileCommit[]> {
    const root = await this.findRoot();
    return parseFileCommits(await this.runGit(root, ["log", "--format=%H %s", "--", changedFile.path]));
  }

  async getCommitFileDiff(changedFile: ChangedFile, commit: FileCommit): Promise<string> {
    const root = await this.findRoot();
    // -m with --first-parent shows a merge commit against its first parent, and --root covers the first commit
    const diffTreeArguments = ["diff-tree", "--root", "-m", "--first-parent", "--no-commit-id", "-p", FULL_FILE_CONTEXT_ARGUMENT];
    return this.runGit(root, [...diffTreeArguments, commit.id, "--", changedFile.path]);
  }

  private async diffFile(changedFile: ChangedFile, diffArguments: string[]): Promise<string> {
    const root = await this.findRoot();
    if (changedFile.status === UNTRACKED_STATUS) {
      return this.runGitDiffNoIndex(root, changedFile.path, diffArguments);
    }
    return this.runGit(root, ["diff", ...diffArguments, "HEAD", "--", changedFile.path]);
  }

  private async findRoot(): Promise<string> {
    return (await this.runGit(this.directory, ["rev-parse", "--show-toplevel"])).trim();
  }

  private async runGitDiffNoIndex(root: string, untrackedPath: string, diffArguments: string[]): Promise<string> {
    try {
      return await this.runGit(root, ["diff", ...diffArguments, "--no-index", "--", "/dev/null", untrackedPath]);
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
    const { stdout } = await execFileAsync("git", ["--no-optional-locks", ...args], { cwd: workingDirectory, maxBuffer: MAX_GIT_OUTPUT_BYTES });
    return stdout;
  }
}
