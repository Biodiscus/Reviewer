import { BrowserWindow, dialog, ipcMain } from "electron";
import type { Attachment, ClaudeStep, IpcChannel, RecentEntry, ReviewReply } from "../../common/reviewerApi";
import { validateSettings } from "../../common/settings/settings";
import { validateTitleBarColors } from "../../common/settings/titleBarColors";
import type { ApplicationMenu } from "../windows/applicationMenu";
import { applyTheme } from "../windows/applyTheme";
import { chooseAndRemember } from "./chooseEntry";
import type { ClaudeCli } from "../claude/claudeCli";
import type { ProjectWatchers } from "../git/projectWatchers";
import { ReviewService } from "../review/reviewService";
import type { ProjectWindows } from "../windows/projectWindows";
import type { AttachmentStore } from "../storage/attachmentStore";
import type { RecentEntriesStore } from "../storage/recentEntriesStore";
import type { SettingsStore } from "../storage/settingsStore";
import type { UpdateChecker } from "../updates/updateChecker";

export function registerIpcHandlers(
  recentEntries: RecentEntriesStore,
  applicationMenu: ApplicationMenu,
  settingsStore: SettingsStore,
  projectWindows: ProjectWindows,
  projectWatchers: ProjectWatchers,
  claudeCli: ClaudeCli,
  attachmentStore: AttachmentStore,
  updateChecker: UpdateChecker,
): void {
  async function chooseAndShow(window: BrowserWindow, kind: RecentEntry["kind"]): Promise<void> {
    const entry = await chooseAndRemember(window, recentEntries, kind);
    if (entry) {
      await projectWindows.show(entry, window);
    }
    await applicationMenu.refresh();
  }

  async function findProject(projectPath: unknown): Promise<RecentEntry> {
    const entries = await recentEntries.list();
    const project = entries.find((entry) => entry.path === projectPath);
    if (!project) {
      throw new Error(`Rejected request for a path that is not a recent entry: ${projectPath}`);
    }
    return project;
  }

  const reviewService = new ReviewService(findProject, claudeCli, settingsStore);

  async function watchProject(window: BrowserWindow, projectPath: unknown): Promise<void> {
    projectWatchers.watch(window, await reviewService.findProjectDirectory(projectPath));
  }

  async function chooseAttachments(window: BrowserWindow): Promise<Attachment[]> {
    const choice = await dialog.showOpenDialog(window, { properties: ["openFile", "multiSelections"] });
    return Promise.all(choice.filePaths.map((filePath) => attachmentStore.copyFile(filePath)));
  }

  async function confirm(window: BrowserWindow, message: unknown): Promise<boolean> {
    if (typeof message !== "string") {
      throw new Error("Rejected confirmation with an invalid message");
    }
    const choice = await dialog.showMessageBox(window, {
      type: "question",
      message,
      buttons: ["Yes", "Cancel"],
      defaultId: 1,
      cancelId: 1,
    });
    return choice.response === 0;
  }

  async function saveSettings(settings: unknown): Promise<void> {
    const validSettings = validateSettings(settings);
    await settingsStore.save(validSettings);
    applyTheme(validSettings);
    await applicationMenu.refresh();
    for (const window of BrowserWindow.getAllWindows()) {
      projectWindows.applyScale(window, validSettings.uiScalePercent);
      window.webContents.send("settings:changed" satisfies IpcChannel);
    }
  }

  async function submitReview(window: BrowserWindow, projectPath: unknown, prompt: unknown): Promise<ReviewReply[]> {
    const sendStep = (step: ClaudeStep) => window.webContents.send("claude:step" satisfies IpcChannel, step);
    return reviewService.submitReview(projectPath, prompt, sendStep);
  }

  async function popupMenu(window: BrowserWindow, label: unknown, x: unknown, y: unknown): Promise<void> {
    if (typeof label !== "string" || typeof x !== "number" || typeof y !== "number") {
      throw new Error("Rejected menu popup with invalid arguments");
    }
    applicationMenu.popup(window, label, x, y);
  }

  function handleFromWindow(
    channel: IpcChannel,
    handler: (window: BrowserWindow, ...args: unknown[]) => Promise<unknown>,
  ): void {
    ipcMain.handle(channel, (event, ...args) => {
      const window = BrowserWindow.fromWebContents(event.sender);
      if (!window) {
        throw new Error(`Rejected IPC call "${channel}" from an unknown sender`);
      }
      return handler(window, ...args);
    });
  }

  function handle(channel: IpcChannel, handler: (...args: unknown[]) => Promise<unknown>): void {
    handleFromWindow(channel, (_window, ...args) => handler(...args));
  }

  handle("recent-entries:list", () => recentEntries.list());
  handleFromWindow("dialog:open-folder", (window) => chooseAndShow(window, "folder"));
  handleFromWindow("dialog:open-file", (window) => chooseAndShow(window, "file"));
  handle("git:list-changed-files", (projectPath) => reviewService.listChangedFiles(projectPath));
  handle("git:get-changed-file-tree", (projectPath) => reviewService.getChangedFileTree(projectPath));
  handle("git:get-file-diff", (projectPath, filePath) => reviewService.getFileDiff(projectPath, filePath));
  handle("git:get-full-file-diff", (projectPath, filePath) =>
    reviewService.getFullFileDiff(projectPath, filePath),
  );
  handle("git:get-file-commits", (projectPath, filePath) => reviewService.getFileCommits(projectPath, filePath));
  handle("git:get-commit-file-diff", (projectPath, filePath, commitId) =>
    reviewService.getCommitFileDiff(projectPath, filePath, commitId),
  );
  handleFromWindow("project:watch", watchProject);
  handle("claude:get-account", () => claudeCli.getAccount());
  handle("claude:login", () => claudeCli.login());
  handle("claude:logout", () => claudeCli.logout());
  handle("claude:get-usage-limits", () => claudeCli.getUsageLimits());
  handleFromWindow("claude:submit-review", submitReview);
  handle("review:apply-suggestion", (projectPath, filePath, request) =>
    reviewService.applySuggestion(projectPath, filePath, request),
  );
  handle("review:apply-file-edits", (projectPath, request) => reviewService.applyFileEdits(projectPath, request));
  handle("review:delete-files", (projectPath, filePaths) => reviewService.deleteFiles(projectPath, filePaths));
  handle("review:save-pasted-image", (bytes, mimeType) => attachmentStore.savePastedImage(bytes, mimeType));
  handleFromWindow("review:choose-attachments", chooseAttachments);
  handleFromWindow("dialog:confirm", confirm);
  handle("app:get-version", async () => updateChecker.currentVersion);
  handle("updates:check", () => updateChecker.askToInstallNewerRelease());
  handle("settings:get", () => settingsStore.get());
  handle("settings:save", saveSettings);
  handleFromWindow("menu:popup", popupMenu);
  handleFromWindow("window:set-title-bar-colors", async (window, colors) =>
    projectWindows.setTitleBarColors(window, validateTitleBarColors(colors)),
  );
}
