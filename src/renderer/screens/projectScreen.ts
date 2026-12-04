import type { ChangedFile, DiffLine, FileTreeNode, RecentEntry, ReviewerApi, Settings } from "../../common/reviewerApi";
import { ReviewComments } from "../../common/reviewComments.js";
import type { Screen } from "../screenNavigator.js";
import { createIcon } from "../icon.js";
import { createFileComment } from "./fileComment.js";
import { listenForShortcuts } from "../shortcuts.js";

const FOLDER_ICON_PATH =
  "M1.75 1A1.75 1.75 0 0 0 0 2.75v10.5C0 14.216.784 15 1.75 15h12.5A1.75 1.75 0 0 0 16 13.25v-8.5A1.75 1.75 0 0 0 14.25 3H7.5a.25.25 0 0 1-.2-.1l-.9-1.2C6.07 1.26 5.55 1 5 1H1.75Z";
const FILE_ICON_PATH =
  "M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Zm6.75.062V4.25c0 .138.112.25.25.25h2.688l-.011-.013-2.914-2.914-.013-.011Z";

type FolderNode = Extract<FileTreeNode, { kind: "folder" }>;
type FileNode = Extract<FileTreeNode, { kind: "file" }>;
type SelectFile = (fileItem: HTMLElement, changedFile: ChangedFile) => void;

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
    const settings = await this.reviewerApi.getSettings();
    const fileChanges = await this.loadFileChanges();
    const review = new ReviewComments();
    const { reviewBar, commentCount } = createReviewBar();
    const projectView = document.createElement("main");
    const showReviewMode = () => {
      projectView.classList.toggle("review-mode", review.count > 0);
      commentCount.textContent = `${review.count} comment(s)`;
    };
    const overviewSections = fileChanges.map((fileChange) =>
      createOverviewSection(fileChange, settings, review, showReviewMode),
    );
    const sectionsByPath = new Map(
      fileChanges.map((fileChange, index) => [fileChange.changedFile.path, overviewSections[index]]),
    );
    const fileTree = await this.reviewerApi.getChangedFileTree(this.project.path);

    const heading = document.createElement("h1");
    heading.textContent = this.project.path;

    const body = document.createElement("div");
    body.className = "project-body";
    const explorer = createFileExplorer(fileTree, sectionsByPath);
    body.append(explorer, createChangesOverview(overviewSections));

    projectView.className = "project";
    projectView.append(heading, reviewBar, body);
    listenForShortcuts(
      projectView,
      () => settings.keymap,
      new Map([
        ["nextFile", () => selectAdjacentFile(explorer, 1)],
        ["previousFile", () => selectAdjacentFile(explorer, -1)],
      ]),
    );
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

function createFileExplorer(fileTree: FileTreeNode[], sectionsByPath: Map<string, HTMLElement>): HTMLElement {
  const explorer = document.createElement("nav");
  explorer.className = "file-explorer";

  function selectFile(fileItem: HTMLElement, changedFile: ChangedFile): void {
    explorer.querySelector("li.selected")?.classList.remove("selected");
    fileItem.classList.add("selected");
    sectionsByPath.get(changedFile.path)?.scrollIntoView();
  }

  explorer.append(createTreeList(fileTree, selectFile));
  return explorer;
}

function selectAdjacentFile(explorer: HTMLElement, offset: number): void {
  const fileItems = [...explorer.querySelectorAll<HTMLElement>("li.file")];
  const selectedIndex = fileItems.findIndex((fileItem) => fileItem.classList.contains("selected"));
  fileItems[selectedIndex + offset]?.click();
}

function createTreeList(nodes: FileTreeNode[], selectFile: SelectFile): HTMLElement {
  const items = nodes.map((node) =>
    node.kind === "folder" ? createFolderItem(node, selectFile) : createFileItem(node, selectFile),
  );

  const list = document.createElement("ul");
  list.append(...items);
  return list;
}

function createFolderItem(folder: FolderNode, selectFile: SelectFile): HTMLElement {
  const name = document.createElement("summary");
  name.append(createIcon(FOLDER_ICON_PATH), folder.name);

  const details = document.createElement("details");
  details.open = true;
  details.append(name, createTreeList(folder.children, selectFile));

  const item = document.createElement("li");
  item.append(details);
  return item;
}

function createFileItem(file: FileNode, selectFile: SelectFile): HTMLElement {
  const status = createSpan("file-status", file.changedFile.status.trim());
  const name = createSpan("file-name", file.name);

  const item = document.createElement("li");
  item.className = "file";
  item.title = file.changedFile.path;
  item.append(createIcon(FILE_ICON_PATH), name, status);
  item.addEventListener("click", () => selectFile(item, file.changedFile));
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

function createReviewBar(): { reviewBar: HTMLElement; commentCount: HTMLElement } {
  const commentCount = createSpan("comment-count", "");
  const submitButton = document.createElement("button");
  submitButton.textContent = "Submit review";

  const reviewBar = document.createElement("div");
  reviewBar.className = "review-bar";
  reviewBar.append(commentCount, submitButton);
  return { reviewBar, commentCount };
}

function createOverviewSection(
  fileChange: FileChange,
  settings: Settings,
  review: ReviewComments,
  onCommentPlaced: () => void,
): HTMLElement {
  const contentLines = fileChange.diffLines.filter((diffLine) => diffLine.kind !== "header");
  const shownLines = settings.showContextLines
    ? contentLines
    : contentLines.filter((diffLine) => diffLine.kind !== "context");

  const diff = document.createElement("div");
  diff.className = "diff";
  diff.style.fontSize = `${settings.diffFontSize}px`;
  diff.append(...shownLines.map(createDiffLine));

  const { commentButton, commentPanel } = createFileComment(fileChange.changedFile.path, review, onCommentPlaced);

  const section = document.createElement("article");
  section.append(createOverviewHeader(fileChange, commentButton), commentPanel, diff);
  return section;
}

function createOverviewHeader(fileChange: FileChange, commentButton: HTMLButtonElement): HTMLElement {
  const addedCount = countLines(fileChange.diffLines, "added");
  const removedCount = countLines(fileChange.diffLines, "removed");

  const added = document.createElement("span");
  added.className = "added-count";
  added.textContent = `+${addedCount}`;

  const removed = document.createElement("span");
  removed.className = "removed-count";
  removed.textContent = `−${removedCount}`;

  const heading = document.createElement("h2");
  heading.append(fileChange.changedFile.path, added, removed, commentButton);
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
