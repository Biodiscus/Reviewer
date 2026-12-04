import type { DiffLine, FileCommit, ReviewerApi } from "../../common/reviewerApi";
import { showFileContent } from "../../common/git/commitContent.js";
import { signal } from "../vendor/preact.js";

export class FileHistory {
  readonly commits = signal<FileCommit[]>([]);
  readonly selectedCommit = signal<FileCommit | undefined>(undefined);
  readonly isShowingChanges = signal(true);
  private readonly commitDiffLines = signal<DiffLine[]>([]);

  constructor(
    private readonly reviewerApi: ReviewerApi,
    private readonly projectPath: string,
    private readonly path: string,
  ) {}

  get shownLines(): DiffLine[] {
    const codeLines = this.commitDiffLines.value.filter((diffLine) => diffLine.kind !== "header" && diffLine.kind !== "hunk");
    return this.isShowingChanges.value ? codeLines : showFileContent(codeLines);
  }

  async loadCommits(): Promise<void> {
    const commits = await this.reviewerApi.getFileCommits(this.projectPath, this.path);
    this.commits.value = commits;
    const selectedId = this.selectedCommit.value?.id;
    if (selectedId !== undefined && !commits.some((commit) => commit.id === selectedId)) {
      this.selectedCommit.value = undefined;
    }
  }

  async selectCommit(commitId: string | undefined): Promise<void> {
    if (commitId === undefined) {
      this.selectedCommit.value = undefined;
      return;
    }
    try {
      this.commitDiffLines.value = await this.reviewerApi.getCommitFileDiff(this.projectPath, this.path, commitId);
    } catch (error) {
      window.alert((error as Error).message);
      return;
    }
    this.selectedCommit.value = this.commits.value.find((commit) => commit.id === commitId);
  }

  toggleShowingChanges(): void {
    this.isShowingChanges.value = !this.isShowingChanges.value;
  }
}
