import type { EditorHost } from "../../common/ipc/webviewMessages.js";
import type { RecentEntry, ReviewerApi } from "../../common/reviewerApi";
import { effect, h, useRef } from "../vendor/preact.js";
import { findAutoSendDelaySeconds } from "../../common/settings/autoSend.js";
import { UI_SCALE_STEP_PERCENT } from "../../common/settings/uiScale.js";
import { listenForShortcuts } from "../shortcuts.js";
import type { Screen } from "../screenNavigator.js";
import { IconButton } from "../ui/iconButton.js";
import { joinClasses } from "../ui/classNames.js";
import { mountView } from "../ui/mountView.js";
import { ReviewPaneSplitter, SidebarSplitter } from "../ui/splitter.js";
import { TabPane, type PaneTab } from "../ui/tabPane.js";
import { ChangesOverview } from "./changesOverview.js";
import { FindBar } from "../search/findBar.js";
import { FileExplorer } from "./fileExplorer.js";
import { FileView } from "./fileView.js";
import { OVERVIEW_TAB_ID, ProjectModel } from "./projectModel.js";
import { runReviewPaneCommand } from "../vscode/reviewPaneCommands.js";
import { ReviewPane } from "./reviewPane.js";

export class ProjectScreen implements Screen {
  constructor(
    private readonly reviewerApi: ReviewerApi,
    private readonly project: RecentEntry,
    private readonly topbar: HTMLElement,
    private readonly editorHost?: EditorHost,
  ) {}

  async render(): Promise<HTMLElement> {
    const model = await ProjectModel.load(this.reviewerApi, this.project.path);
    const container = mountView(<ProjectView model={model} isEditorHosted={this.editorHost !== undefined} />);
    if (this.editorHost) {
      this.handOverToEditor(model, this.editorHost);
    } else {
      this.topbar.append(mountView(<PaneToggles model={model} />));
    }

    if (!this.editorHost) {
      this.listenForKeymapShortcuts(container, model);
    }
    this.reviewerApi.onSettingsChanged(() => {
      model.reloadSettings().catch((error) => console.error("Applying the settings failed", error));
    });
    this.reviewerApi.onClaudeStep((step) => model.addClaudeStep(step));
    this.loadChangesAndWatch(model).catch((error) => window.alert((error as Error).message));
    return container;
  }

  private listenForKeymapShortcuts(container: HTMLElement, model: ProjectModel): void {
    listenForShortcuts(
      container,
      () => model.settings.value.keymap,
      new Map([
        ["nextFile", () => model.selectAdjacentFile(1)],
        ["previousFile", () => model.selectAdjacentFile(-1)],
        ["undo", () => document.execCommand("undo")],
        ["redo", () => document.execCommand("redo")],
        ["sendReview", () => model.submitReview()],
        ["applySuggestion", () => model.applyFirstSuggestion()],
        ["rejectSuggestion", () => model.rejectFirstSuggestion()],
        ["zoomIn", () => model.changeUiScale(UI_SCALE_STEP_PERCENT)],
        ["zoomOut", () => model.changeUiScale(-UI_SCALE_STEP_PERCENT)],
        ["resetZoom", () => model.resetUiScale()],
        ["find", () => model.showFindBar()],
      ]),
    );
  }

  private async loadChangesAndWatch(model: ProjectModel): Promise<void> {
    await model.loadChanges();
    await this.reviewerApi.watchProject(this.project.path);
    this.reviewerApi.onProjectChanged(() => model.requestRefresh());
    if (this.editorHost) {
      await this.openPendingFile(model, this.editorHost);
    }
  }

  // The editor has its own file explorer and review pane, so the screen shows only the changes
  private handOverToEditor(model: ProjectModel, editorHost: EditorHost): void {
    model.isSidebarVisible.value = false;
    model.hideReviewPane();
    editorHost.onFileOpened((path) => model.showFileInOverview(path));
    model.openFileInEditor = (path) =>
      editorHost.openFileInEditor(path).catch((error) => window.alert((error as Error).message));
    model.openFileView = (path) =>
      editorHost.openFileView(path).catch((error) => window.alert((error as Error).message));
    editorHost.onReviewPaneCommand((command) => runReviewPaneCommand(model, command));
    effect(() => {
      const snapshot = {
        threads: model.review.comments.all,
        claudeStatus: model.claudeStatus.value,
        claudeSteps: model.claudeSteps.value,
        autoSendDelaySeconds: findAutoSendDelaySeconds(model.settings.value),
      };
      editorHost.publishReviewPane(snapshot).catch((error) => console.error("Updating the review pane failed", error));
    });
  }

  private async openPendingFile(model: ProjectModel, editorHost: EditorHost): Promise<void> {
    const pendingPath = await editorHost.takePendingFile();
    if (pendingPath) {
      model.showFileInOverview(pendingPath);
    }
  }
}

function ProjectView({ model, isEditorHosted }: { model: ProjectModel; isEditorHosted: boolean }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  return (
    <main class={joinClasses("project", model.isReviewPaneVisible && "review-mode")}>
      {!isEditorHosted && <header class="project-header">{model.projectPath}</header>}
      {model.isFindBarVisible.value && (
        <FindBar
          searchRootRef={bodyRef}
          focusRequest={model.findBarFocusRequest.value}
          onOpenSection={(path) => (model.pathOpenedByFind.value = path)}
          onClose={() => model.hideFindBar()}
        />
      )}
      <div
        class={joinClasses("project-body", !model.isSidebarVisible.value && "sidebar-collapsed")}
        ref={bodyRef}
      >
        <FileExplorer model={model} />
        <SidebarSplitter bodyRef={bodyRef} />
        <TabPane
          tabs={listTabs(model)}
          isHeaderHidden={isEditorHosted && model.openFilePaths.value.length === 0}
          activeTabId={model.activeTabId.value}
          onSelectTab={(id) => model.selectTab(id)}
          onCloseTab={(id) => model.closeTab(id)}
        />
        <ReviewPaneSplitter bodyRef={bodyRef} />
        <ReviewPane model={model} />
      </div>
    </main>
  );
}

function PaneToggles({ model }: { model: ProjectModel }) {
  return (
    <div class="pane-toggles">
      <IconButton
        name="panelLeft"
        label="Show or hide the file list"
        onClick={() => (model.isSidebarVisible.value = !model.isSidebarVisible.value)}
      />
      <IconButton
        name="panelRight"
        label="Show or hide the review"
        onClick={() => model.toggleReviewPane()}
      />
    </div>
  );
}

function listTabs(model: ProjectModel): PaneTab[] {
  const overviewTab: PaneTab = {
    id: OVERVIEW_TAB_ID,
    label: "Overview",
    title: "Overview",
    isClosable: false,
    renderContent: (isHidden) => <ChangesOverview model={model} isHidden={isHidden} />,
  };
  const fileTabs = model.openFilePaths.value.map(
    (path): PaneTab => ({
      id: path,
      label: getFileName(path),
      title: path,
      isClosable: true,
      renderContent: (isHidden) => <FileView model={model} path={path} isHidden={isHidden} />,
    }),
  );
  return [overviewTab, ...fileTabs];
}

function getFileName(path: string): string {
  return path.split("/").at(-1)!;
}
