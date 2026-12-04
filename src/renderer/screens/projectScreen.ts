import type { ChangedFile, DiffLine, RecentEntry, ReviewerApi } from "../../common/reviewerApi";
import type { Screen } from "../screenNavigator.js";

interface FileChange {
  changedFile: ChangedFile;
  diffLines: DiffLine[];
}

export class ProjectScreen implements Screen {
  constructor(
    private readonly reviewerApi: ReviewerApi,
    private readonly project: RecentEntry,
  ) {}

  async render(): Promise<HTMLElement> {
    const fileChanges = await this.loadFileChanges();
    const overviewSections = fileChanges.map(createOverviewSection);

    const heading = document.createElement("h1");
    heading.textContent = this.project.path;

    const body = document.createElement("div");
    body.className = "project-body";
    body.append(createFileExplorer(fileChanges, overviewSections), createChangesOverview(overviewSections));

    const projectView = document.createElement("main");
    projectView.className = "project";
    projectView.append(heading, body);
    return projectView;
  }

  private async loadFileChanges(): Promise<FileChange[]> {
    const changedFiles = await this.reviewerApi.listChangedFiles(this.project.path);
    return Promise.all(
      changedFiles.map(async (changedFile) => ({
        changedFile,
        diffLines: await this.reviewerApi.getFileDiff(this.project.path, changedFile.path),
      })),
    );
  }
}

function createFileExplorer(fileChanges: FileChange[], overviewSections: HTMLElement[]): HTMLElement {
  const explorer = document.createElement("nav");
  explorer.className = "file-explorer";

  const list = document.createElement("ul");
  fileChanges.forEach((fileChange, index) => {
    const item = document.createElement("li");
    item.textContent = `${fileChange.changedFile.status} ${fileChange.changedFile.path}`;
    item.addEventListener("click", () => overviewSections[index].scrollIntoView());
    list.append(item);
  });

  explorer.append(list);
  return explorer;
}

function createChangesOverview(overviewSections: HTMLElement[]): HTMLElement {
  const overview = document.createElement("section");
  overview.className = "changes-overview";
  overview.append(...overviewSections);
  return overview;
}

function createOverviewSection(fileChange: FileChange): HTMLElement {
  const heading = document.createElement("h2");
  heading.textContent = fileChange.changedFile.path;

  const diff = document.createElement("pre");
  diff.append(...fileChange.diffLines.map(createDiffLine));

  const section = document.createElement("article");
  section.append(heading, diff);
  return section;
}

function createDiffLine(diffLine: DiffLine): HTMLElement {
  const line = document.createElement("span");
  line.className = `diff-line diff-${diffLine.kind}`;
  line.textContent = diffLine.text;
  return line;
}
