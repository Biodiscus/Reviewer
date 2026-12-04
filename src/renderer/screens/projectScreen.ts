import type { ChangedFile, DiffLine, FileTreeNode, RecentEntry, ReviewerApi, Settings } from "../../common/reviewerApi";
import { GENERIC_MONOSPACE, toCssFontFamily } from "../../common/fontFamily.js";
import { commentKey, describeTarget, ReviewComments, type CommentTarget } from "../../common/reviewComments.js";
import { findCommentedCode } from "../../common/suggestion.js";
import type { Screen } from "../screenNavigator.js";
import { createSpan } from "../dom.js";
import { createIcon, createIconButton, REMOVE_ICON_PATH } from "../icon.js";
import { createDiffView } from "./diffView.js";
import { createFileComment, type FileCommentControls } from "./fileComment.js";
import { listenForShortcuts } from "../shortcuts.js";
import { loadLanguageForPath } from "../syntaxHighlight.js";

const FOLDER_ICON_PATH =
  "M1.75 1A1.75 1.75 0 0 0 0 2.75v10.5C0 14.216.784 15 1.75 15h12.5A1.75 1.75 0 0 0 16 13.25v-8.5A1.75 1.75 0 0 0 14.25 3H7.5a.25.25 0 0 1-.2-.1l-.9-1.2C6.07 1.26 5.55 1 5 1H1.75Z";
const FILE_ICON_PATH =
  "M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Zm6.75.062V4.25c0 .138.112.25.25.25h2.688l-.011-.013-2.914-2.914-.013-.011Z";

const COLLAPSE_ICON_PATH =
  "M12.78 5.22a.749.749 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.06 0L3.22 6.28a.749.749 0 1 1 1.06-1.06L8 8.939l3.72-3.719a.749.749 0 0 1 1.06 0Z";
const SUBMIT_ICON_PATH =
  "M.989 8 .064 2.68a1.342 1.342 0 0 1 1.85-1.462l13.402 5.744a1.13 1.13 0 0 1 0 2.076L1.913 14.782a1.343 1.343 0 0 1-1.85-1.463L.99 8Zm.603-5.288L2.38 7.25h4.87a.75.75 0 0 1 0 1.5H2.38l-.788 4.538L13.929 8Z";
const EDIT_ICON_PATH =
  "M11.013 1.427a1.75 1.75 0 0 1 2.474 0l1.086 1.086a1.75 1.75 0 0 1 0 2.474l-8.61 8.61c-.21.21-.47.364-.756.445l-3.251.93a.75.75 0 0 1-.927-.928l.929-3.25c.081-.286.235-.547.445-.758l8.61-8.61Zm.176 4.823L9.75 4.81l-6.286 6.287a.253.253 0 0 0-.064.108l-.558 1.953 1.953-.558a.253.253 0 0 0 .108-.064Zm1.238-3.763a.25.25 0 0 0-.354 0L10.811 3.75l1.439 1.44 1.263-1.263a.25.25 0 0 0 0-.354Z";

type FolderNode = Extract<FileTreeNode, { kind: "folder" }>;
type FileNode = Extract<FileTreeNode, { kind: "file" }>;
type SelectFile = (fileItem: HTMLElement, changedFile: ChangedFile) => void;
type CommentAction = (target: CommentTarget) => void;

interface FileChange {
  changedFile: ChangedFile;
  diffLines: DiffLine[];
}

type CommentControlsByKey = Map<string, FileCommentControls>;

export class ProjectScreen implements Screen {
  constructor(
    private readonly reviewerApi: ReviewerApi,
    private readonly project: RecentEntry,
  ) {}

  async render(): Promise<HTMLElement> {
    const settings = await this.reviewerApi.getSettings();
    const fileChanges = await this.loadFileChanges();
    const review = new ReviewComments();
    const projectView = document.createElement("main");
    const reviewPane = document.createElement("aside");
    reviewPane.className = "review-pane";
    const commentControlsByKey: CommentControlsByKey = new Map();
    const editComment = (target: CommentTarget) => {
      const commentControls = commentControlsByKey.get(commentKey(target))!;
      commentControls.commentPanel.closest("article")?.classList.remove("collapsed");
      commentControls.commentPanel.scrollIntoView();
      commentControls.openEditor();
    };
    const removeComment = (target: CommentTarget) => commentControlsByKey.get(commentKey(target))!.removeComment();
    const showReviewMode = () => {
      projectView.classList.toggle("review-mode", review.count > 0);
      showReviewComments(reviewPane, review, editComment, removeComment);
    };
    const sectionElements = fileChanges.map((fileChange) =>
      createOverviewSection(fileChange, settings, review, commentControlsByKey, showReviewMode),
    );
    const sectionsByPath = new Map(
      fileChanges.map((fileChange, index) => [fileChange.changedFile.path, sectionElements[index]]),
    );
    const fileTree = await this.reviewerApi.getChangedFileTree(this.project.path);

    const heading = document.createElement("h1");
    heading.textContent = this.project.path;

    const body = document.createElement("div");
    body.className = "project-body";
    const explorer = createFileExplorer(fileTree, sectionsByPath);
    body.append(explorer, createChangesOverview(sectionElements), reviewPane);

    projectView.className = "project";
    projectView.append(heading, body);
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
      changedFiles.map(async (changedFile) => {
        await loadLanguageForPath(changedFile.path);
        return {
          changedFile,
          diffLines: await this.reviewerApi.getFileDiff(this.project.path, changedFile.path),
        };
      }),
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

function showReviewComments(
  reviewPane: HTMLElement,
  review: ReviewComments,
  editComment: CommentAction,
  removeComment: CommentAction,
): void {
  const heading = document.createElement("h2");
  heading.textContent = `${review.count} comment(s)`;

  const submitButton = createIconButton(SUBMIT_ICON_PATH, "Submit review");

  const header = document.createElement("div");
  header.className = "review-pane-header";
  header.append(heading, submitButton);

  const commentItems = review.all.map((comment) => {
    const path = createSpan("review-pane-path", describeTarget(comment.target));
    const editButton = createIconButton(EDIT_ICON_PATH, "Edit this comment");
    editButton.addEventListener("click", () => editComment(comment.target));
    const removeButton = createIconButton(REMOVE_ICON_PATH, "Remove this comment");
    removeButton.addEventListener("click", () => removeComment(comment.target));

    const commentHeader = document.createElement("div");
    commentHeader.className = "review-pane-comment-header";
    commentHeader.append(path, editButton, removeButton);

    const item = document.createElement("li");
    item.append(commentHeader);
    return item;
  });
  const list = document.createElement("ul");
  list.append(...commentItems);

  reviewPane.replaceChildren(header, list);
}

function createOverviewSection(
  fileChange: FileChange,
  settings: Settings,
  review: ReviewComments,
  commentControlsByKey: CommentControlsByKey,
  onCommentChanged: () => void,
): HTMLElement {
  const contentLines = fileChange.diffLines.filter((diffLine) => diffLine.kind !== "header");
  const shownLines = settings.showContextLines
    ? contentLines
    : contentLines.filter((diffLine) => diffLine.kind !== "context");

  const path = fileChange.changedFile.path;
  const getCommentControls = (target: CommentTarget) => {
    const key = commentKey(target);
    if (!commentControlsByKey.has(key)) {
      const commentedCode = target.line ? findCommentedCode(fileChange.diffLines, target.line) : [];
      commentControlsByKey.set(key, createFileComment(target, review, onCommentChanged, commentedCode));
    }
    return commentControlsByKey.get(key)!;
  };

  const diff = createDiffView(shownLines, path, getCommentControls);
  diff.style.fontSize = `${settings.diffFontSize}px`;
  diff.style.tabSize = String(settings.tabSize);
  diff.style.fontFamily = `${toCssFontFamily(settings.diffFontFamily)}, ${GENERIC_MONOSPACE}`;
  diff.style.fontVariantLigatures = settings.showFontLigatures ? "normal" : "none";

  const fileCommentControls = getCommentControls({ path });

  const section = document.createElement("article");
  section.append(
    createOverviewHeader(fileChange, fileCommentControls.commentButton, section),
    fileCommentControls.commentPanel,
    diff,
  );
  return section;
}

function createOverviewHeader(
  fileChange: FileChange,
  commentButton: HTMLButtonElement,
  section: HTMLElement,
): HTMLElement {
  const addedCount = countLines(fileChange.diffLines, "added");
  const removedCount = countLines(fileChange.diffLines, "removed");

  const added = document.createElement("span");
  added.className = "added-count";
  added.textContent = `+${addedCount}`;

  const removed = document.createElement("span");
  removed.className = "removed-count";
  removed.textContent = `−${removedCount}`;

  const collapseButton = createIconButton(COLLAPSE_ICON_PATH, "Collapse or expand this file");
  collapseButton.className = "collapse-button";
  collapseButton.addEventListener("click", () => section.classList.toggle("collapsed"));

  const viewedCheckbox = document.createElement("input");
  viewedCheckbox.type = "checkbox";
  viewedCheckbox.addEventListener("change", () =>
    section.classList.toggle("collapsed", viewedCheckbox.checked),
  );
  const viewedLabel = document.createElement("label");
  viewedLabel.className = "viewed-label";
  viewedLabel.append(viewedCheckbox, "Viewed");

  const heading = document.createElement("h2");
  heading.append(collapseButton, fileChange.changedFile.path, added, removed, viewedLabel, commentButton);
  return heading;
}

function countLines(diffLines: DiffLine[], kind: DiffLine["kind"]): number {
  return diffLines.filter((diffLine) => diffLine.kind === kind).length;
}
