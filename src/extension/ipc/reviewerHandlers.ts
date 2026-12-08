import { tmpdir } from "node:os";
import path from "node:path";
import type { ReviewPaneSnapshot } from "../../common/ipc/reviewPaneMessages";
import type { WebviewEvent } from "../../common/ipc/webviewMessages";
import type { RecentEntry } from "../../common/reviewerApi";
import { resolveProjectFilePath } from "../../main/files/projectFilePath";
import { ClaudeCli } from "../../main/claude/claudeCli";
import { WorkspaceWatcher } from "../watching/workspaceWatcher";
import { ReviewService } from "../../main/review/reviewService";
import { AttachmentStore } from "../../main/storage/attachmentStore";
import { SettingsStore } from "../../main/storage/settingsStore";
import { RequestRouter } from "./requestRouter";
import type { ReviewPaneRelay } from "./reviewPaneRelay";

export interface ReviewerHandlersOptions {
  claudeExecutable: string;
  projectDirectory: string;
  storageDirectory: string;
  sendEvent: (event: WebviewEvent) => void;
  reviewPaneRelay: ReviewPaneRelay;
  openFileInEditor: (absolutePath: string) => Promise<void>;
  openFileView: (projectPath: string) => void;
  takePendingFile: () => string | undefined;
}

export class ReviewerHandlers {
  private readonly settingsStore: SettingsStore;
  private readonly attachmentStore: AttachmentStore;
  private readonly claudeCli: ClaudeCli;
  private readonly reviewService: ReviewService;
  private projectWatcher: WorkspaceWatcher | undefined;

  private readonly projectDirectory: string;
  private readonly sendEvent: (event: WebviewEvent) => void;
  private readonly reviewPaneRelay: ReviewPaneRelay;
  private readonly openFileInEditor: (absolutePath: string) => Promise<void>;
  private readonly openFileView: (projectPath: string) => void;
  private readonly takePendingFile: () => string | undefined;

  constructor(options: ReviewerHandlersOptions) {
    this.projectDirectory = options.projectDirectory;
    this.sendEvent = options.sendEvent;
    this.reviewPaneRelay = options.reviewPaneRelay;
    this.openFileInEditor = options.openFileInEditor;
    this.openFileView = options.openFileView;
    this.takePendingFile = options.takePendingFile;
    this.settingsStore = new SettingsStore(path.join(options.storageDirectory, "settings.json"));
    this.attachmentStore = new AttachmentStore(path.join(tmpdir(), "reviewer-attachments"));
    this.claudeCli = new ClaudeCli(options.claudeExecutable, this.attachmentStore.directory);
    const findProject = (projectPath: unknown) => this.findProject(projectPath);
    this.reviewService = new ReviewService(findProject, this.claudeCli, this.settingsStore);
  }

  createRouter(): RequestRouter {
    const reviewService = this.reviewService;
    return new RequestRouter({
      "git:list-changed-files": (projectPath) => reviewService.listChangedFiles(projectPath),
      "git:get-changed-file-tree": (projectPath) => reviewService.getChangedFileTree(projectPath),
      "git:get-file-diff": (projectPath, filePath) => reviewService.getFileDiff(projectPath, filePath),
      "git:get-full-file-diff": (projectPath, filePath) => reviewService.getFullFileDiff(projectPath, filePath),
      "git:get-file-commits": (projectPath, filePath) => reviewService.getFileCommits(projectPath, filePath),
      "git:get-commit-file-diff": (projectPath, filePath, commitId) =>
        reviewService.getCommitFileDiff(projectPath, filePath, commitId),
      "review:apply-suggestion": (projectPath, filePath, request) =>
        reviewService.applySuggestion(projectPath, filePath, request),
      "review:apply-file-edits": (projectPath, request) => reviewService.applyFileEdits(projectPath, request),
      "review:save-pasted-image": (bytes, mimeType) => this.attachmentStore.savePastedImage(bytes, mimeType),
      "claude:get-account": () => this.claudeCli.getAccount(),
      "claude:login": () => this.claudeCli.login(),
      "claude:logout": () => this.claudeCli.logout(),
      "claude:get-usage-limits": () => this.claudeCli.getUsageLimits(),
      "claude:submit-review": (projectPath, prompt) =>
        reviewService.submitReview(projectPath, prompt, (step) => this.sendEvent({ event: "claude:step", payload: step })),
      "settings:get": () => this.settingsStore.get(),
      "project:watch": (projectPath) => this.watchProject(projectPath),
      "editor:open-file": async (filePath) =>
        this.openFileInEditor(resolveProjectFilePath(this.projectDirectory, filePath as string)),
      "editor:open-file-view": async (filePath) => this.openFileView(filePath as string),
      "editor:take-pending-file": async () => this.takePendingFile(),
      "review-pane:publish-state": async (snapshot) => this.reviewPaneRelay.publish(snapshot as ReviewPaneSnapshot),
    });
  }

  dispose(): void {
    this.projectWatcher?.close();
  }

  private async findProject(projectPath: unknown): Promise<RecentEntry> {
    if (projectPath !== this.projectDirectory) {
      throw new Error(`Rejected request for a path that is not the open folder: ${projectPath}`);
    }
    return { path: this.projectDirectory, kind: "folder" };
  }

  private async watchProject(projectPath: unknown): Promise<void> {
    const directory = await this.reviewService.findProjectDirectory(projectPath);
    this.projectWatcher?.close();
    this.projectWatcher = new WorkspaceWatcher(directory, () => this.sendEvent({ event: "project:changed" }));
  }
}
