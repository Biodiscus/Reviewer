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
  const items = fileChanges.map(createFileExplorerItem);
  items.forEach((item, index) => {
    item.addEventListener("click", () => {
      items.forEach((otherItem) => otherItem.classList.toggle("selected", otherItem === item));
      overviewSections[index].scrollIntoView();
    });
  });

  const list = document.createElement("ul");
  list.append(...items);

  const explorer = document.createElement("nav");
  explorer.className = "file-explorer";
  explorer.append(list);
  return explorer;
}

function createFileExplorerItem(fileChange: FileChange): HTMLElement {
  const status = document.createElement("span");
  status.className = "file-status";
  status.textContent = fileChange.changedFile.status.trim();

  const path = document.createElement("span");
  path.textContent = fileChange.changedFile.path;

  const item = document.createElement("li");
  item.append(status, path);
  return item;
}

function createChangesOverview(overviewSections: HTMLElement[]): HTMLElement {
  const overview = document.createElement("section");
  overview.className = "changes-overview";
  overview.append(...overviewSections);
  if (overviewSections.length === 0) {
    const noChanges = document.createElement("p");
    noChanges.textContent = "No changes.";
    overview.append(noChanges);
  }
  return overview;
}

function createOverviewSection(fileChange: FileChange): HTMLElement {
  const diff = document.createElement("div");
  diff.className = "diff";
  diff.append(...fileChange.diffLines.map(createDiffLine));

  const section = document.createElement("article");
  section.append(createOverviewHeader(fileChange), diff);
  return section;
}

function createOverviewHeader(fileChange: FileChange): HTMLElement {
  const addedCount = countLines(fileChange.diffLines, "added");
  const removedCount = countLines(fileChange.diffLines, "removed");

  const added = document.createElement("span");
  added.className = "added-count";
  added.textContent = `+${addedCount}`;

  const removed = document.createElement("span");
  removed.className = "removed-count";
  removed.textContent = `−${removedCount}`;

  const heading = document.createElement("h2");
  heading.append(fileChange.changedFile.path, added, removed);
  return heading;
}

function countLines(diffLines: DiffLine[], kind: DiffLine["kind"]): number {
  return diffLines.filter((diffLine) => diffLine.kind === kind).length;
}

function createDiffLine(diffLine: DiffLine): HTMLElement {
  const oldLineNumber = createSpan("line-number", diffLine.oldLineNumber?.toString() ?? "");
  const newLineNumber = createSpan("line-number", diffLine.newLineNumber?.toString() ?? "");
  const text = createSpan("line-text", diffLine.text);

  const line = document.createElement("div");
  line.className = `diff-line diff-${diffLine.kind}`;
  line.append(oldLineNumber, newLineNumber, text);
  return line;
}

function createSpan(className: string, text: string): HTMLElement {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}
