import type { ClaudeStatus } from "../../common/ipc/reviewPaneMessages.js";
import type { Attachment, ChangedFile, ClaudeStep, DiffLine, FileTreeNode, ReviewerApi, Settings } from "../../common/reviewerApi";
import { filterFileTree, listFilePaths } from "../../common/files/fileTree.js";
import { createHiddenFileMatcher } from "../../common/files/hiddenFiles.js";
import { isCommentedContextLine, showCommentedSections } from "../../common/review/commentedSections.js";
import {
  buildReviewPrompt,
  commentKey,
  GENERAL_COMMENT_TARGET,
  isGeneralComment,
  type CommentedLine,
  type CommentTarget,
} from "../../common/review/reviewComments.js";
import { canApplyChanges, findCommentedCode, listOpenSuggestions, type OpenChanges } from "../../common/review/suggestion.js";
import { buildGravatarUrl } from "../../common/settings/gravatar.js";
import { clampUiScalePercent, DEFAULT_UI_SCALE_PERCENT } from "../../common/settings/uiScale.js";
import { FileHistory } from "./fileHistory.js";
import { ObservableReview } from "../review/observableReview.js";
import type { SuggestionActions } from "../review/suggestionButtons.js";
import { computed, signal, type Signal } from "../vendor/preact.js";

export const OVERVIEW_TAB_ID = "";

const REJECTED_SUGGESTION_START = "Rejected your suggestion: ";

export interface FileChange {
  changedFile: ChangedFile;
  diffLines: DiffLine[];
}

export interface CommentDraft {
  target: CommentTarget;
  text: Signal<string>;
  attachments: Signal<Attachment[]>;
  editedMessageIndex?: number;
  isRejectingSuggestion: boolean;
}

export type RevealRequest = { kind: "file"; path: string } | { kind: "thread"; target: CommentTarget };

interface ProjectContent {
  settings: Settings;
  userAvatarUrl: string | undefined;
}

export class ProjectModel {
  readonly review = new ObservableReview();
  readonly settings: Signal<Settings>;
  readonly fileChanges = signal<FileChange[]>([]);
  readonly fileTree = signal<FileTreeNode[]>([]);
  readonly areHiddenFilesShown = signal(false);
  private readonly hiddenFileMatcher = computed(() => createHiddenFileMatcher(this.settings.value.hiddenFilePatterns));
  readonly hiddenFileCount = computed(
    () => this.fileChanges.value.filter((fileChange) => this.hiddenFileMatcher.value(fileChange.changedFile.path)).length,
  );
  readonly shownFileChanges = computed(() => {
    if (this.areHiddenFilesShown.value) {
      return this.fileChanges.value;
    }
    return this.fileChanges.value.filter((fileChange) => !this.hiddenFileMatcher.value(fileChange.changedFile.path));
  });
  readonly shownFileTree = computed(() => {
    if (this.areHiddenFilesShown.value) {
      return this.fileTree.value;
    }
    return filterFileTree(this.fileTree.value, (path) => !this.hiddenFileMatcher.value(path));
  });
  readonly isLoadingChanges = signal(true);
  readonly userAvatarUrl: Signal<string | undefined>;
  readonly fullDiffLinesByPath = signal<ReadonlyMap<string, DiffLine[]>>(new Map());
  readonly openFilePaths = signal<string[]>([]);
  readonly activeTabId = signal(OVERVIEW_TAB_ID);
  readonly isSidebarVisible = signal(true);
  readonly isFindBarVisible = signal(false);
  readonly pathOpenedByFind = signal<string | undefined>(undefined);
  readonly findBarFocusRequest = signal(0);
  private readonly reviewPaneChoice = signal<boolean | undefined>(undefined);
  readonly selectedPath = signal<string | undefined>(undefined);
  readonly drafts = signal<ReadonlyMap<string, CommentDraft>>(new Map());
  readonly collapsedPaths = signal<ReadonlySet<string>>(new Set());
  readonly viewedPaths = signal<ReadonlySet<string>>(new Set());
  readonly collapsedThreadKeys = signal<ReadonlySet<string>>(new Set());
  readonly claudeStatus = signal<ClaudeStatus | undefined>(undefined);
  readonly claudeSteps = signal<ClaudeStep[]>([]);
  readonly revealRequest = signal<RevealRequest | undefined>(undefined);
  // Set when an editor shows the real files, which then open from a file title
  openFileInEditor: ((path: string) => void) | undefined;
  // Set when an editor shows a file's history and diff in a tab of its own
  openFileView: ((path: string) => void) | undefined;
  readonly suggestionActions: SuggestionActions = {
    apply: (target, changes) => this.applyChanges(target, changes),
    reject: (target) => this.rejectSuggestion(target),
  };
  private readonly fileHistories = new Map<string, FileHistory>();
  private pendingRefresh = Promise.resolve();

  static async load(reviewerApi: ReviewerApi, projectPath: string): Promise<ProjectModel> {
    const settings = await reviewerApi.getSettings();
    const content = { settings, userAvatarUrl: await findUserAvatarUrl(settings) };
    return new ProjectModel(reviewerApi, projectPath, content);
  }

  private constructor(
    private readonly reviewerApi: ReviewerApi,
    readonly projectPath: string,
    content: ProjectContent,
  ) {
    this.settings = signal(content.settings);
    this.userAvatarUrl = signal(content.userAvatarUrl);
  }

  async loadChanges(): Promise<void> {
    try {
      await this.refresh();
    } finally {
      this.isLoadingChanges.value = false;
    }
  }

  // Until the user chooses, the review pane follows whether there is a review
  get isReviewPaneVisible(): boolean {
    return this.reviewPaneChoice.value ?? this.review.comments.count > 0;
  }

  showFindBar(): void {
    this.isFindBarVisible.value = true;
    this.findBarFocusRequest.value += 1;
  }

  hideFindBar(): void {
    this.isFindBarVisible.value = false;
    this.pathOpenedByFind.value = undefined;
  }

  hideReviewPane(): void {
    this.reviewPaneChoice.value = false;
  }

  toggleReviewPane(): void {
    this.reviewPaneChoice.value = !this.isReviewPaneVisible;
  }

  isFileHidden(path: string): boolean {
    return this.hiddenFileMatcher.value(path);
  }

  findAllLines(path: string): DiffLine[] {
    const fileChange = this.fileChanges.value.find((candidate) => candidate.changedFile.path === path);
    return this.fullDiffLinesByPath.value.get(path) ?? fileChange?.diffLines ?? [];
  }

  findFileHistory(path: string): FileHistory {
    if (!this.fileHistories.has(path)) {
      this.fileHistories.set(path, new FileHistory(this.reviewerApi, this.projectPath, path));
    }
    return this.fileHistories.get(path)!;
  }

  findShownLines(fileChange: FileChange): DiffLine[] {
    const contentLines = fileChange.diffLines.filter((diffLine) => diffLine.kind !== "header");
    const commentedContextLines = this.findCommentedContextLines(fileChange.changedFile.path);
    const sectionLines = showCommentedSections(contentLines, this.findAllLines(fileChange.changedFile.path), commentedContextLines);
    if (this.settings.value.showContextLines) {
      return sectionLines;
    }
    return sectionLines.filter(
      (diffLine) => diffLine.kind !== "context" || isCommentedContextLine(diffLine, commentedContextLines),
    );
  }

  findLineTargets(path: string): CommentTarget[] {
    const threadTargets = this.review.comments.all.map((thread) => thread.target);
    const draftTargets = [...this.drafts.value.values()].map((draft) => draft.target);
    const targetsByKey = new Map([...threadTargets, ...draftTargets].map((target) => [commentKey(target), target]));
    return [...targetsByKey.values()].filter((target) => target.path === path && target.line !== undefined);
  }

  hasThreads(path: string): boolean {
    return this.review.comments.all.some((thread) => thread.target.path === path);
  }

  selectFile(path: string): void {
    this.selectedPath.value = path;
    this.revealRequest.value = { kind: "file", path };
  }

  showFileInOverview(path: string): void {
    this.activeTabId.value = OVERVIEW_TAB_ID;
    this.selectFile(path);
  }

  selectAdjacentFile(offset: number): void {
    const paths = listFilePaths(this.shownFileTree.value);
    const selectedIndex = paths.indexOf(this.selectedPath.value ?? "");
    const adjacentPath = paths[selectedIndex + offset];
    if (adjacentPath !== undefined) {
      this.selectFile(adjacentPath);
    }
  }

  openFileFromTitle(path: string): void {
    if (this.openFileView) {
      this.openFileView(path);
    } else {
      this.openFileTab(path);
    }
  }

  async openFileTab(path: string): Promise<void> {
    try {
      await this.loadFullDiffLines(path);
      await this.findFileHistory(path).loadCommits();
    } catch (error) {
      window.alert((error as Error).message);
      return;
    }
    if (!this.openFilePaths.value.includes(path)) {
      this.openFilePaths.value = [...this.openFilePaths.value, path];
    }
    this.activeTabId.value = path;
  }

  selectTab(id: string): void {
    this.activeTabId.value = id;
  }

  closeTab(path: string): void {
    this.openFilePaths.value = this.openFilePaths.value.filter((openPath) => openPath !== path);
    this.activeTabId.value = OVERVIEW_TAB_ID;
  }

  toggleSectionCollapsed(path: string): void {
    this.setSectionCollapsed(path, !this.collapsedPaths.value.has(path));
  }

  setSectionCollapsed(path: string, isCollapsed: boolean): void {
    this.collapsedPaths.value = withMember(this.collapsedPaths.value, path, isCollapsed);
  }

  setFileViewed(path: string, isViewed: boolean): void {
    this.viewedPaths.value = withMember(this.viewedPaths.value, path, isViewed);
    this.setSectionCollapsed(path, isViewed);
  }

  // A file collapsed on purpose was skipped, not read
  canMarkViewedByScrolling(path: string): boolean {
    return this.settings.value.markViewedOnScroll && !this.collapsedPaths.value.has(path);
  }

  markViewedByScrolling(path: string): void {
    this.viewedPaths.value = withMember(this.viewedPaths.value, path, true);
  }

  toggleThreadCollapsed(target: CommentTarget): void {
    const key = commentKey(target);
    this.collapsedThreadKeys.value = withMember(this.collapsedThreadKeys.value, key, !this.collapsedThreadKeys.value.has(key));
  }

  showComment(target: CommentTarget): void {
    this.activeTabId.value = OVERVIEW_TAB_ID;
    this.setSectionCollapsed(target.path, false);
    this.expandThread(target);
    this.revealRequest.value = { kind: "thread", target };
  }

  openEditor(target: CommentTarget): void {
    this.expandThread(target);
    if (!this.drafts.value.has(commentKey(target))) {
      this.setDraft({ target, text: signal(""), attachments: signal([]), isRejectingSuggestion: false });
    }
  }

  toggleEditor(target: CommentTarget): void {
    if (this.drafts.value.has(commentKey(target))) {
      this.closeEditor(target);
    } else {
      this.openEditor(target);
    }
  }

  startRejection(target: CommentTarget): void {
    this.expandThread(target);
    this.setDraft({
      target,
      text: signal(REJECTED_SUGGESTION_START),
      attachments: signal([]),
      isRejectingSuggestion: true,
    });
  }

  editMessage(target: CommentTarget, messageIndex: number): void {
    const { text, attachments } = this.review.comments.getMessages(target)[messageIndex];
    this.expandThread(target);
    this.setDraft({
      target,
      text: signal(text),
      attachments: signal(attachments),
      editedMessageIndex: messageIndex,
      isRejectingSuggestion: false,
    });
  }

  closeEditor(target: CommentTarget): void {
    const remainingDrafts = new Map(this.drafts.value);
    remainingDrafts.delete(commentKey(target));
    this.drafts.value = remainingDrafts;
  }

  saveDraft(target: CommentTarget): void {
    const draft = this.drafts.value.get(commentKey(target))!;
    this.review.change((review) => {
      if (draft.editedMessageIndex !== undefined) {
        review.editMessage(target, draft.editedMessageIndex, draft.text.value, draft.attachments.value);
        return;
      }
      const messageCount = review.getMessages(target).length;
      review.addMessage(target, draft.text.value, new Date(), draft.attachments.value);
      const hasAddedReason = review.getMessages(target).length > messageCount;
      if (draft.isRejectingSuggestion && hasAddedReason) {
        review.rejectLatestSuggestion(target);
      }
    });
    this.clearFinishedClaudeStatus();
    this.closeEditor(target);
  }

  removeMessage(target: CommentTarget, messageIndex: number): void {
    this.review.change((review) => review.removeMessage(target, messageIndex));
    this.closeEditor(target);
  }

  removeThread(target: CommentTarget): void {
    this.review.change((review) => review.removeThread(target));
    this.closeEditor(target);
  }

  async discardReview(): Promise<void> {
    if (await this.reviewerApi.confirm("Discard the whole review?")) {
      this.review.comments.all.forEach((thread) => this.removeThread(thread.target));
      this.clearFinishedClaudeStatus();
    }
  }

  private clearFinishedClaudeStatus(): void {
    if (this.claudeStatus.value?.kind !== "waiting") {
      this.claudeStatus.value = undefined;
    }
  }

  editComment(target: CommentTarget): void {
    this.showComment(target);
    this.openEditor(target);
  }

  rejectSuggestion(target: CommentTarget): void {
    this.showComment(target);
    this.startRejection(target);
  }

  async savePastedImage(image: File): Promise<string> {
    const bytes = new Uint8Array(await image.arrayBuffer());
    return this.reviewerApi.savePastedImage(bytes, image.type);
  }

  chooseAttachments(): Promise<Attachment[]> {
    return this.reviewerApi.chooseAttachments();
  }

  async applyChanges(target: CommentTarget, changes: OpenChanges): Promise<void> {
    try {
      await this.writeChanges(target, changes);
      this.review.change((review) => review.acceptLatestSuggestion(target));
      this.closeEditor(target);
    } catch (error) {
      window.alert((error as Error).message);
    }
  }

  // The suggestion goes first: it is checked against the line numbers on screen, which a file edit could move
  private async writeChanges(target: CommentTarget, { suggestion, fileEdits, deletedPaths }: OpenChanges): Promise<void> {
    if (suggestion !== undefined && target.line?.kind === "added") {
      const line = target.line;
      const allLines = this.findAllLines(target.path);
      const request = { line, expectedCode: findCommentedCode(allLines, line), suggestion };
      await this.reviewerApi.applySuggestion(this.projectPath, target.path, request);
    }
    if (fileEdits.length > 0) {
      await this.reviewerApi.applyFileEdits(this.projectPath, fileEdits);
    }
    if (deletedPaths.length > 0) {
      await this.reviewerApi.deleteFiles(this.projectPath, deletedPaths);
    }
  }

  async applyFirstSuggestion(): Promise<void> {
    const openSuggestion = listOpenSuggestions(this.review.comments.all).find(({ target, changes }) =>
      canApplyChanges(target, changes),
    );
    if (openSuggestion) {
      await this.applyChanges(openSuggestion.target, openSuggestion.changes);
    }
  }

  rejectFirstSuggestion(): void {
    const [openSuggestion] = listOpenSuggestions(this.review.comments.all);
    if (openSuggestion) {
      this.rejectSuggestion(openSuggestion.target);
    }
  }

  changeUiScale(stepPercent: number): Promise<void> {
    return this.saveUiScale(this.settings.value.uiScalePercent + stepPercent);
  }

  resetUiScale(): Promise<void> {
    return this.saveUiScale(DEFAULT_UI_SCALE_PERCENT);
  }

  private saveUiScale(percent: number): Promise<void> {
    return this.reviewerApi.saveSettings({ ...this.settings.value, uiScalePercent: clampUiScalePercent(percent) });
  }

  async sendReview(generalComment: string): Promise<void> {
    this.review.change((review) => review.addMessage(GENERAL_COMMENT_TARGET, generalComment, new Date()));
    await this.submitReview();
  }

  async submitReview(): Promise<void> {
    if (this.claudeStatus.value?.kind === "waiting") {
      return;
    }
    const discardedTargets = this.review.change((review) => review.discardRepliesToPendingMessages());
    discardedTargets.forEach((target) => this.closeEditor(target));
    const askedThreads = this.review.comments.pending;
    if (askedThreads.length === 0) {
      return;
    }
    this.claudeStatus.value = { kind: "waiting" };
    this.claudeSteps.value = [];
    try {
      const replies = await this.reviewerApi.submitReview(this.projectPath, buildReviewPrompt(askedThreads));
      const repliedTargets = this.review.change((review) => review.addClaudeReplies(askedThreads, replies, new Date()));
      repliedTargets.forEach((target) => this.closeEditor(target));
      this.claudeStatus.value = { kind: "done" };
    } catch (error) {
      this.claudeStatus.value = { kind: "failed", message: (error as Error).message };
    }
  }

  addClaudeStep(step: ClaudeStep): void {
    this.claudeSteps.value = [...this.claudeSteps.value, step];
  }

  requestRefresh(): void {
    this.pendingRefresh = this.pendingRefresh
      .then(() => this.refresh())
      .catch((error) => console.error("Refreshing the changed files failed", error));
  }

  async reloadSettings(): Promise<void> {
    const settings = await this.reviewerApi.getSettings();
    this.userAvatarUrl.value = await findUserAvatarUrl(settings);
    this.settings.value = settings;
  }

  private async refresh(): Promise<void> {
    const latestFileChanges = await loadFileChanges(this.reviewerApi, this.projectPath);
    const latestFileTree = await this.reviewerApi.getChangedFileTree(this.projectPath);
    const latestPaths = new Set(latestFileChanges.map((fileChange) => fileChange.changedFile.path));
    const changedPaths = this.findChangedPaths(latestFileChanges);
    const isKept = (target: CommentTarget) => isGeneralComment(target) || latestPaths.has(target.path);

    this.review.change((review) => {
      review.all.filter((thread) => !isKept(thread.target)).forEach((thread) => review.removeThread(thread.target));
      changedPaths.forEach((path) => review.markFileOutdated(path));
    });
    this.drafts.value = new Map([...this.drafts.value].filter(([, draft]) => isKept(draft.target)));
    this.fullDiffLinesByPath.value = new Map(
      [...this.fullDiffLinesByPath.value].filter(([path]) => !changedPaths.includes(path)),
    );
    this.fileChanges.value = latestFileChanges;
    this.fileTree.value = latestFileTree;
    this.openFilePaths.value = this.openFilePaths.value.filter((path) => latestPaths.has(path));
    if (!this.openFilePaths.value.includes(this.activeTabId.value)) {
      this.activeTabId.value = OVERVIEW_TAB_ID;
    }
    const changedOpenPaths = this.openFilePaths.value.filter((path) => changedPaths.includes(path));
    await Promise.all(changedOpenPaths.map((path) => this.loadFullDiffLines(path)));
    await Promise.all(this.openFilePaths.value.map((path) => this.findFileHistory(path).loadCommits()));
  }

  private findChangedPaths(latestFileChanges: FileChange[]): string[] {
    const previousFileChanges = new Map(this.fileChanges.value.map((fileChange) => [fileChange.changedFile.path, fileChange]));
    return latestFileChanges
      .filter((fileChange) => {
        const previous = previousFileChanges.get(fileChange.changedFile.path);
        return !previous || JSON.stringify(previous.diffLines) !== JSON.stringify(fileChange.diffLines);
      })
      .map((fileChange) => fileChange.changedFile.path);
  }

  private async loadFullDiffLines(path: string): Promise<void> {
    const fullDiffLines = await this.reviewerApi.getFullFileDiff(this.projectPath, path);
    this.fullDiffLinesByPath.value = new Map(this.fullDiffLinesByPath.value).set(path, fullDiffLines);
  }

  private findCommentedContextLines(path: string): CommentedLine[] {
    return this.review.comments.all
      .filter((thread) => thread.target.path === path && thread.target.line?.kind === "context")
      .map((thread) => thread.target.line!);
  }

  private setDraft(draft: CommentDraft): void {
    this.drafts.value = new Map(this.drafts.value).set(commentKey(draft.target), draft);
  }

  private expandThread(target: CommentTarget): void {
    this.collapsedThreadKeys.value = withMember(this.collapsedThreadKeys.value, commentKey(target), false);
  }
}

async function loadFileChanges(reviewerApi: ReviewerApi, projectPath: string): Promise<FileChange[]> {
  const changedFiles = await reviewerApi.listChangedFiles(projectPath);
  return Promise.all(
    changedFiles.map(async (changedFile) => ({
      changedFile,
      diffLines: await reviewerApi.getFileDiff(projectPath, changedFile.path),
    })),
  );
}

async function findUserAvatarUrl(settings: Settings): Promise<string | undefined> {
  return settings.gravatarEmail ? buildGravatarUrl(settings.gravatarEmail) : undefined;
}

function withMember(set: ReadonlySet<string>, member: string, isMember: boolean): ReadonlySet<string> {
  const copy = new Set(set);
  if (isMember) {
    copy.add(member);
  } else {
    copy.delete(member);
  }
  return copy;
}
