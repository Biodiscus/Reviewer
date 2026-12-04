import type { ChangedFile, DiffLine, FileTreeNode, RecentEntry, ReviewerApi, Settings } from "../../common/reviewerApi";
import { buildGravatarUrl } from "../../common/settings/gravatar.js";
import { GENERIC_MONOSPACE, toCssFontFamily } from "../../common/settings/fontFamily.js";
import { getChangeKind, type ChangeKind } from "../../common/git/gitStatus.js";
import {
  buildReviewPrompt,
  commentKey,
  describeTarget,
  getThreadStatus,
  ReviewComments,
  type CommentedLine,
  type CommentTarget,
  type ReviewThread,
} from "../../common/review/reviewComments.js";
import { isCommentedContextLine, showCommentedSections } from "../../common/review/commentedSections.js";
import { findCommentedCode, findLastCommentedRowIndex, findOpenSuggestion } from "../../common/review/suggestion.js";
import type { Screen } from "../screenNavigator.js";
import { createSpan, createSpinner } from "../ui/dom.js";
import { createTabPane } from "../ui/tabPane.js";
import { createIcon, createIconButton } from "../ui/icon.js";
import { showContextMenu, type ContextMenuItem } from "../ui/contextMenu.js";
import {
  createSuggestionButtons,
  createSuggestionStatusBadge,
  type SuggestionActions,
} from "../review/suggestionButtons.js";
import { createDiffView } from "./diffView.js";
import { createFileComment, type FileCommentControls } from "./fileComment.js";
import { listenForShortcuts } from "../shortcuts.js";
import { createReviewPaneSplitter, createSidebarSplitter } from "../ui/splitter.js";
import { loadLanguageForPath } from "../review/syntaxHighlight.js";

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

const OVERVIEW_TAB_ID = "";

type CommentAction = (target: CommentTarget) => void;

interface FileChange {
  changedFile: ChangedFile;
  diffLines: DiffLine[];
  fullDiffLines?: DiffLine[];
}

type CommentControlsByKey = Map<string, FileCommentControls>;

type GetCommentControls = (target: CommentTarget) => FileCommentControls;

interface SectionSource {
  fileChange: FileChange;
  commentControlsByKey: CommentControlsByKey;
}

interface FileSection {
  fileChange: FileChange;
  element: HTMLElement;
  shownLines: DiffLine[];
  commentControlsByKey: CommentControlsByKey;
  getCommentControls: GetCommentControls;
  placeThreadPanels: () => void;
}

interface FileView {
  element: HTMLElement;
  placeThreadPanels: () => void;
}

type SectionsByPath = Map<string, FileSection>;

export class ProjectScreen implements Screen {
  constructor(
    private readonly reviewerApi: ReviewerApi,
    private readonly project: RecentEntry,
  ) {}

  async render(): Promise<HTMLElement> {
    let settings = await this.reviewerApi.getSettings();
    let userAvatarUrl = await findUserAvatarUrl(settings);
    const fileChanges = await this.loadFileChanges();
    const review = new ReviewComments();
    const projectView = document.createElement("main");
    const reviewPane = document.createElement("aside");
    reviewPane.className = "review-pane";
    const sectionsByPath: SectionsByPath = new Map();
    const tabPane = createTabPane();
    const findCommentControls = (target: CommentTarget) =>
      sectionsByPath.get(target.path)!.commentControlsByKey.get(commentKey(target))!;
    const showComment = (target: CommentTarget) => {
      tabPane.selectTab(OVERVIEW_TAB_ID);
      const commentPanel = findCommentControls(target).commentPanel;
      commentPanel.closest("article")?.classList.remove("collapsed");
      commentPanel.scrollIntoView();
    };
    const editComment = (target: CommentTarget) => {
      showComment(target);
      findCommentControls(target).openEditor();
    };
    const removeComment = (target: CommentTarget) => findCommentControls(target).removeThread();
    const rejectSuggestion = (target: CommentTarget) => {
      showComment(target);
      findCommentControls(target).startRejection();
    };
    const applySuggestion = async (target: CommentTarget, suggestion: string) => {
      const line = target.line!;
      const { fileChange } = sectionsByPath.get(target.path)!;
      const request = { line, expectedCode: findCommentedCode(findAllLines(fileChange), line), suggestion };
      try {
        await this.reviewerApi.applySuggestion(this.project.path, target.path, request);
        review.acceptLatestSuggestion(target);
        findCommentControls(target).showThread();
        showReviewMode();
      } catch (error) {
        window.alert((error as Error).message);
      }
    };
    const discardReview = () => {
      if (window.confirm("Discard the whole review?")) {
        review.all.forEach((thread) => removeComment(thread.target));
      }
    };
    const claudeStatus = document.createElement("section");
    claudeStatus.className = "claude-status";
    let isWaitingForClaude = false;
    const submitReview = async () => {
      if (isWaitingForClaude) {
        return;
      }
      const discardedTargets = review.discardRepliesToPendingMessages();
      discardedTargets.forEach((target) => findCommentControls(target).showThread());
      showReviewMode();
      const askedThreads = review.pending;
      if (askedThreads.length === 0) {
        return;
      }
      isWaitingForClaude = true;
      claudeStatus.replaceChildren(createSpinner(), "Claude is reading your review…");
      try {
        const replies = await this.reviewerApi.submitReview(this.project.path, buildReviewPrompt(askedThreads));
        const repliedTargets = review.addClaudeReplies(askedThreads, replies, new Date());
        repliedTargets.forEach((target) => findCommentControls(target).showThread());
        showReviewMode();
        claudeStatus.replaceChildren();
      } catch (error) {
        const failure = document.createElement("p");
        failure.className = "claude-status-error";
        failure.textContent = (error as Error).message;
        claudeStatus.replaceChildren(failure);
      } finally {
        isWaitingForClaude = false;
      }
    };
    const showReviewMode = () => {
      projectView.classList.toggle("review-mode", review.count > 0);
      showReviewComments(reviewPane, review, claudeStatus, {
        showComment,
        editComment,
        removeComment,
        suggestionActions,
        discardReview,
        submitReview,
      });
    };
    const suggestionActions = { apply: applySuggestion, reject: rejectSuggestion };
    const openFileTab = async (path: string) => {
      try {
        const section = sectionsByPath.get(path)!;
        section.fileChange.fullDiffLines = await this.reviewerApi.getFullFileDiff(this.project.path, path);
        const fileView = createFileView(section, settings, review);
        tabPane.openTab({
          id: path,
          label: getFileName(path),
          title: path,
          content: fileView.element,
          isClosable: true,
          onShown: fileView.placeThreadPanels,
        });
      } catch (error) {
        window.alert((error as Error).message);
      }
    };
    const createSection = (fileChange: FileChange, commentControlsByKey: CommentControlsByKey = new Map()) =>
      createOverviewSection(
        { fileChange, commentControlsByKey },
        settings,
        userAvatarUrl,
        review,
        showReviewMode,
        suggestionActions,
        openFileTab,
      );
    for (const fileChange of fileChanges) {
      sectionsByPath.set(fileChange.changedFile.path, createSection(fileChange));
    }
    const fileTree = await this.reviewerApi.getChangedFileTree(this.project.path);

    const body = document.createElement("div");
    body.className = "project-body";
    const explorer = createFileExplorer(fileTree, sectionsByPath);
    const changesOverview = createChangesOverview(sectionsByPath);
    const reviewPaneSplitter = createReviewPaneSplitter(body);
    reviewPaneSplitter.classList.add("review-pane-splitter");
    const showOverviewThreads = () => {
      let hasRebuiltSection = false;
      for (const [path, section] of sectionsByPath) {
        const latestLines = findShownLines(section.fileChange, settings, review);
        if (JSON.stringify(latestLines) === JSON.stringify(section.shownLines)) {
          section.placeThreadPanels();
        } else {
          sectionsByPath.set(path, createSection(section.fileChange, section.commentControlsByKey));
          hasRebuiltSection = true;
        }
      }
      if (hasRebuiltSection) {
        showSections(changesOverview, sectionsByPath);
      }
    };
    tabPane.openTab({
      id: OVERVIEW_TAB_ID,
      label: "Overview",
      title: "Overview",
      content: changesOverview,
      isClosable: false,
      onShown: showOverviewThreads,
    });
    body.append(explorer, createSidebarSplitter(body), tabPane.element, reviewPaneSplitter, reviewPane);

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

    const refreshFileChanges = async () => {
      const latestFileChanges = await this.loadFileChanges();
      const latestFileTree = await this.reviewerApi.getChangedFileTree(this.project.path);
      const latestPaths = new Set(latestFileChanges.map((fileChange) => fileChange.changedFile.path));
      review.all
        .filter((thread) => !latestPaths.has(thread.target.path))
        .forEach((thread) => review.removeThread(thread.target));

      const previousSections = new Map(sectionsByPath);
      sectionsByPath.clear();
      for (const fileChange of latestFileChanges) {
        const path = fileChange.changedFile.path;
        const previousSection = previousSections.get(path);
        if (previousSection && hasSameDiff(previousSection.fileChange, fileChange)) {
          sectionsByPath.set(path, previousSection);
          continue;
        }
        review.markFileOutdated(path);
        sectionsByPath.set(path, createSection(fileChange));
      }
      showSections(changesOverview, sectionsByPath);
      showFileTree(explorer, latestFileTree, sectionsByPath);
      showReviewMode();
    };
    const rebuildSectionsWithNewSettings = async () => {
      settings = await this.reviewerApi.getSettings();
      userAvatarUrl = await findUserAvatarUrl(settings);
      for (const [path, section] of [...sectionsByPath]) {
        sectionsByPath.set(path, createSection(section.fileChange));
      }
      showSections(changesOverview, sectionsByPath);
      showReviewMode();
    };
    this.reviewerApi.onSettingsChanged(() => {
      rebuildSectionsWithNewSettings().catch((error) => console.error("Applying the settings failed", error));
    });
    let pendingRefresh = Promise.resolve();
    await this.reviewerApi.watchProject(this.project.path);
    this.reviewerApi.onProjectChanged(() => {
      pendingRefresh = pendingRefresh
        .then(refreshFileChanges)
        .catch((error) => console.error("Refreshing the changed files failed", error));
    });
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

function hasSameDiff(first: FileChange, second: FileChange): boolean {
  return JSON.stringify(first.diffLines) === JSON.stringify(second.diffLines);
}

function createFileExplorer(fileTree: FileTreeNode[], sectionsByPath: SectionsByPath): HTMLElement {
  const explorer = document.createElement("nav");
  explorer.className = "file-explorer";
  showFileTree(explorer, fileTree, sectionsByPath);
  return explorer;
}

function showFileTree(explorer: HTMLElement, fileTree: FileTreeNode[], sectionsByPath: SectionsByPath): void {
  const selectedPath = explorer.querySelector<HTMLElement>("li.selected")?.title;

  function selectFile(fileItem: HTMLElement, changedFile: ChangedFile): void {
    explorer.querySelector("li.selected")?.classList.remove("selected");
    fileItem.classList.add("selected");
    sectionsByPath.get(changedFile.path)?.element.scrollIntoView();
  }

  explorer.replaceChildren(createTreeList(fileTree, selectFile));
  const fileItems = [...explorer.querySelectorAll<HTMLElement>("li.file")];
  fileItems.find((fileItem) => fileItem.title === selectedPath)?.classList.add("selected");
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

function createChangesOverview(sectionsByPath: SectionsByPath): HTMLElement {
  const overview = document.createElement("section");
  overview.className = "changes-overview";
  showSections(overview, sectionsByPath);
  return overview;
}

function showSections(overview: HTMLElement, sectionsByPath: SectionsByPath): void {
  const sectionElements = [...sectionsByPath.values()].map((section) => section.element);
  overview.replaceChildren(...sectionElements);
  if (sectionElements.length === 0) {
    const noChanges = document.createElement("p");
    noChanges.className = "empty-state";
    noChanges.textContent = "No changes.";
    overview.append(noChanges);
  }
  overview.append(createScrollToTopButton(overview));
}

function createScrollToTopButton(scrollContainer: HTMLElement): HTMLButtonElement {
  const button = createIconButton("arrowUp", "Scroll to top");
  button.className = "scroll-to-top";
  button.addEventListener("click", () => scrollContainer.scrollTo({ top: 0, behavior: "smooth" }));
  return button;
}

interface ReviewActions {
  showComment: CommentAction;
  editComment: CommentAction;
  removeComment: CommentAction;
  suggestionActions: SuggestionActions;
  discardReview: () => void;
  submitReview: () => void;
}

function showReviewComments(
  reviewPane: HTMLElement,
  review: ReviewComments,
  claudeStatus: HTMLElement,
  actions: ReviewActions,
): void {
  const heading = document.createElement("h2");
  heading.textContent = `${review.count} review(s)`;

  const discardButton = createIconButton("trash2", "Discard review");
  discardButton.addEventListener("click", actions.discardReview);
  const submitButton = createIconButton("send", "Send review to Claude");
  submitButton.addEventListener("click", actions.submitReview);

  const reviewButtons = document.createElement("div");
  reviewButtons.append(discardButton, submitButton);

  const header = document.createElement("div");
  header.className = "review-pane-header";
  header.append(heading, reviewButtons);

  const commentItems = review.all.map((comment) => {
    const path = createSpan("review-pane-path", describeTarget(comment.target));
    const replyCount = comment.messages.length - 1;
    const replyCountButton = createIconButton("messageSquare", `Replies: ${replyCount}. Go to this thread`);
    replyCountButton.append(String(replyCount));
    replyCountButton.addEventListener("click", () => actions.showComment(comment.target));
    const status = getThreadStatus(comment.messages);
    const isWaitingForDecision = status === "answered";
    const suggestion = findOpenSuggestion(comment.messages);
    const suggestionButtons =
      suggestion === undefined ? [] : createSuggestionButtons(comment.target, suggestion, actions.suggestionActions);
    const rowActions = isWaitingForDecision ? suggestionButtons : [createMenuButton(comment, actions)];

    const commentHeader = document.createElement("div");
    commentHeader.className = "review-pane-comment-header";
    commentHeader.append(path, replyCountButton, ...rowActions);

    const item = document.createElement("li");
    item.append(commentHeader);
    if (!isWaitingForDecision) {
      item.addEventListener("contextmenu", (event) => showContextMenu(createThreadMenuItems(comment, actions), event));
    }
    if (status) {
      item.append(createSuggestionStatusBadge(status));
    }
    return item;
  });
  const list = document.createElement("ul");
  list.append(...commentItems);

  reviewPane.replaceChildren(header, list, claudeStatus);
}

function createMenuButton(thread: ReviewThread, actions: ReviewActions): HTMLButtonElement {
  const menuButton = createIconButton("ellipsis", "More actions");
  menuButton.addEventListener("click", (event) => showContextMenu(createThreadMenuItems(thread, actions), event));
  return menuButton;
}

function createThreadMenuItems(thread: ReviewThread, actions: ReviewActions): ContextMenuItem[] {
  const { target } = thread;
  return [
    { label: "Go to comment", run: () => actions.showComment(target) },
    { label: "Edit", run: () => actions.editComment(target) },
    { label: "Delete", run: () => actions.removeComment(target) },
  ];
}

async function findUserAvatarUrl(settings: Settings): Promise<string | undefined> {
  return settings.gravatarEmail ? buildGravatarUrl(settings.gravatarEmail) : undefined;
}

function createOverviewSection(
  { fileChange, commentControlsByKey }: SectionSource,
  settings: Settings,
  userAvatarUrl: string | undefined,
  review: ReviewComments,
  onCommentChanged: () => void,
  suggestionActions: SuggestionActions,
  openFileTab: (path: string) => void,
): FileSection {
  const shownLines = findShownLines(fileChange, settings, review);

  const path = fileChange.changedFile.path;
  const getCommentControls = (target: CommentTarget) => {
    const key = commentKey(target);
    if (!commentControlsByKey.has(key)) {
      const commentedCode = target.line ? findCommentedCode(findAllLines(fileChange), target.line) : [];
      commentControlsByKey.set(key, createFileComment(target, review, onCommentChanged, commentedCode, suggestionActions, userAvatarUrl));
    }
    return commentControlsByKey.get(key)!;
  };

  const diff = createDiffView(shownLines, path, getCommentControls);
  applyDiffFont(diff, settings);

  const fileCommentControls = getCommentControls({ path });

  const section = document.createElement("article");
  section.append(
    createOverviewHeader(fileChange, fileCommentControls.commentButton, section, () => openFileTab(path)),
    fileCommentControls.commentPanel,
    diff,
  );
  const placeOverviewThreadPanels = () =>
    placeThreadPanels(diff, shownLines, path, review, getCommentControls, fileCommentControls.commentPanel);
  placeOverviewThreadPanels();
  return {
    fileChange,
    element: section,
    shownLines,
    commentControlsByKey,
    getCommentControls,
    placeThreadPanels: placeOverviewThreadPanels,
  };
}

function findAllLines(fileChange: FileChange): DiffLine[] {
  return fileChange.fullDiffLines ?? fileChange.diffLines;
}

function findCommentedContextLines(review: ReviewComments, path: string): CommentedLine[] {
  return review.all
    .filter((thread) => thread.target.path === path && thread.target.line?.kind === "context")
    .map((thread) => thread.target.line!);
}

function findShownLines(fileChange: FileChange, settings: Settings, review: ReviewComments): DiffLine[] {
  const contentLines = fileChange.diffLines.filter((diffLine) => diffLine.kind !== "header");
  const commentedContextLines = findCommentedContextLines(review, fileChange.changedFile.path);
  const sectionLines = showCommentedSections(contentLines, findAllLines(fileChange), commentedContextLines);
  if (settings.showContextLines) {
    return sectionLines;
  }
  return sectionLines.filter(
    (diffLine) => diffLine.kind !== "context" || isCommentedContextLine(diffLine, commentedContextLines),
  );
}

// A comment panel is one element, so it sits in the view that is shown. A thread without a row in the view is skipped.
function placeThreadPanels(
  diff: HTMLElement,
  shownLines: DiffLine[],
  path: string,
  review: ReviewComments,
  getCommentControls: GetCommentControls,
  fallbackAnchor: Element | undefined,
): void {
  const rows = [...diff.children];
  for (const { target } of review.all) {
    if (target.path !== path || !target.line) {
      continue;
    }
    const rowIndex = findLastCommentedRowIndex(shownLines, target.line);
    const anchor = rowIndex >= 0 ? rows[rowIndex] : fallbackAnchor;
    anchor?.after(getCommentControls(target).commentPanel);
  }
}

function createOverviewHeader(
  fileChange: FileChange,
  commentButton: HTMLButtonElement,
  section: HTMLElement,
  openFileTab: () => void,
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

  const filePath = createSpan("file-path", fileChange.changedFile.path);
  filePath.addEventListener("click", openFileTab);

  const heading = document.createElement("h2");
  heading.append(collapseButton, filePath, added, removed, viewedLabel, commentButton);
  return heading;
}

function createFileView(section: FileSection, settings: Settings, review: ReviewComments): FileView {
  const { fileChange, getCommentControls } = section;
  const path = fileChange.changedFile.path;
  const allLines = findAllLines(fileChange);
  const codeLines = allLines.filter((diffLine) => diffLine.kind !== "header" && diffLine.kind !== "hunk");
  const diff = createDiffView(codeLines, path, getCommentControls);
  applyDiffFont(diff, settings);

  const element = document.createElement("section");
  element.className = "file-view";
  element.append(diff);
  const placeFileThreadPanels = () =>
    placeThreadPanels(diff, codeLines, path, review, getCommentControls, undefined);
  return { element, placeThreadPanels: placeFileThreadPanels };
}

function applyDiffFont(diff: HTMLElement, settings: Settings): void {
  diff.style.fontSize = `${settings.diffFontSize}px`;
  diff.style.tabSize = String(settings.tabSize);
  diff.style.fontFamily = `${toCssFontFamily(settings.diffFontFamily)}, ${GENERIC_MONOSPACE}`;
  diff.style.fontVariantLigatures = settings.showFontLigatures ? "normal" : "none";
}

function getFileName(path: string): string {
  return path.split("/").at(-1)!;
}

function countLines(diffLines: DiffLine[], kind: DiffLine["kind"]): number {
  return diffLines.filter((diffLine) => diffLine.kind === kind).length;
}
