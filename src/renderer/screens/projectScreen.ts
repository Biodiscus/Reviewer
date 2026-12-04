import type { ChangedFile, DiffLine, FileTreeNode, RecentEntry, ReviewerApi, Settings } from "../../common/reviewerApi";
import { GENERIC_MONOSPACE, toCssFontFamily } from "../../common/fontFamily.js";
import { getChangeKind, type ChangeKind } from "../../common/gitStatus.js";
import { commentKey, describeTarget, ReviewComments, type CommentTarget } from "../../common/reviewComments.js";
import { findCommentedCode } from "../../common/suggestion.js";
import type { Screen } from "../screenNavigator.js";
import { createSpan } from "../dom.js";
import { createIcon, createIconButton } from "../icon.js";
import { createDiffView } from "./diffView.js";
import { createFileComment, type FileCommentControls } from "./fileComment.js";
import { listenForShortcuts } from "../shortcuts.js";
import { createSidebarSplitter } from "../splitter.js";
import { loadLanguageForPath } from "../syntaxHighlight.js";

type FolderNode = Extract<FileTreeNode, { kind: "folder" }>;
type FileNode = Extract<FileTreeNode, { kind: "file" }>;
type SelectFile = (fileItem: HTMLElement, changedFile: ChangedFile) => void;
type ChangeDisplay = { letter: string; label: string };

const CHANGE_DISPLAYS: Record<ChangeKind, ChangeDisplay> = {
  added: { letter: "A", label: "Added" },
  modified: { letter: "M", label: "Modified" },
  deleted: { letter: "D", label: "Deleted" },
  renamed: { letter: "R", label: "Renamed" },
  copied: { letter: "C", label: "Copied" },
  conflict: { letter: "U", label: "Conflict" },
  changed: { letter: "T", label: "Changed" },
};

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
    const removeComment = (target: CommentTarget) => commentControlsByKey.get(commentKey(target))!.removeThread();
    const discardReview = () => {
      if (window.confirm("Discard the whole review?")) {
        review.all.forEach((thread) => removeComment(thread.target));
      }
    };
    const showReviewMode = () => {
      projectView.classList.toggle("review-mode", review.count > 0);
      showReviewComments(reviewPane, review, { editComment, removeComment, discardReview });
    };
    const sectionElements = fileChanges.map((fileChange) =>
      createOverviewSection(fileChange, settings, review, commentControlsByKey, showReviewMode),
    );
    const sectionsByPath = new Map(
      fileChanges.map((fileChange, index) => [fileChange.changedFile.path, sectionElements[index]]),
    );
    const fileTree = await this.reviewerApi.getChangedFileTree(this.project.path);

    const body = document.createElement("div");
    body.className = "project-body";
    const explorer = createFileExplorer(fileTree, sectionsByPath);
    body.append(explorer, createSidebarSplitter(body), createChangesOverview(sectionElements), reviewPane);

    const sidebarToggle = createIconButton("panelLeft", "Show or hide the file list");
    sidebarToggle.addEventListener("click", () => body.classList.toggle("sidebar-collapsed"));
    const header = document.createElement("header");
    header.className = "project-header";
    header.append(sidebarToggle, this.project.path);

    projectView.className = "project";
    projectView.append(header, body);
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
  const disclosureIcon = createIcon("chevronDown");
  disclosureIcon.classList.add("disclosure-icon");
  const name = document.createElement("summary");
  name.append(disclosureIcon, createIcon("folder"), folder.name);

  const details = document.createElement("details");
  details.open = true;
  details.append(name, createTreeList(folder.children, selectFile));

  const item = document.createElement("li");
  item.append(details);
  return item;
}

function createChangeStatus(gitStatus: string): HTMLElement {
  const changeKind = getChangeKind(gitStatus);
  const display = CHANGE_DISPLAYS[changeKind];
  const status = createSpan("file-status", display.letter);
  status.dataset.change = changeKind;
  status.title = display.label;
  status.setAttribute("aria-label", display.label);
  return status;
}

function createFileItem(file: FileNode, selectFile: SelectFile): HTMLElement {
  const status = createChangeStatus(file.changedFile.status);
  const name = createSpan("file-name", file.name);

  const item = document.createElement("li");
  item.className = "file";
  item.title = file.changedFile.path;
  item.append(createIcon("file"), name, status);
  item.addEventListener("click", () => selectFile(item, file.changedFile));
  return item;
}

function createChangesOverview(overviewSections: HTMLElement[]): HTMLElement {
  const overview = document.createElement("section");
  overview.className = "changes-overview";
  overview.append(...overviewSections);
  if (overviewSections.length === 0) {
    const noChanges = document.createElement("p");
    noChanges.className = "empty-state";
    noChanges.textContent = "No changes.";
    overview.append(noChanges);
  }
  overview.append(createScrollToTopButton(overview));
  return overview;
}

function createScrollToTopButton(scrollContainer: HTMLElement): HTMLButtonElement {
  const button = createIconButton("arrowUp", "Scroll to top");
  button.className = "scroll-to-top";
  button.addEventListener("click", () => scrollContainer.scrollTo({ top: 0, behavior: "smooth" }));
  return button;
}

interface ReviewActions {
  editComment: CommentAction;
  removeComment: CommentAction;
  discardReview: () => void;
}

function showReviewComments(reviewPane: HTMLElement, review: ReviewComments, actions: ReviewActions): void {
  const heading = document.createElement("h2");
  heading.textContent = `${review.count} comment(s)`;

  const discardButton = createIconButton("trash2", "Discard review");
  discardButton.addEventListener("click", actions.discardReview);
  const submitButton = createIconButton("send", "Submit review");

  const reviewButtons = document.createElement("div");
  reviewButtons.append(discardButton, submitButton);

  const header = document.createElement("div");
  header.className = "review-pane-header";
  header.append(heading, reviewButtons);

  const commentItems = review.all.map((comment) => {
    const path = createSpan("review-pane-path", describeTarget(comment.target));
    const editButton = createIconButton("pencil", "Reply to this thread");
    editButton.addEventListener("click", () => actions.editComment(comment.target));
    const removeButton = createIconButton("trash2", "Remove this thread");
    removeButton.addEventListener("click", () => actions.removeComment(comment.target));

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

  const collapseButton = createIconButton("chevronDown", "Collapse or expand this file");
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
