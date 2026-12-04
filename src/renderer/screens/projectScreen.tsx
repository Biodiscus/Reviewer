import type { RecentEntry, ReviewerApi } from "../../common/reviewerApi";
import { h, useRef } from "../vendor/preact.js";
import { UI_SCALE_STEP_PERCENT } from "../../common/settings/uiScale.js";
import { listenForShortcuts } from "../shortcuts.js";
import type { Screen } from "../screenNavigator.js";
import { IconButton } from "../ui/iconButton.js";
import { joinClasses } from "../ui/classNames.js";
import { mountView } from "../ui/mountView.js";
import { ReviewPaneSplitter, SidebarSplitter } from "../ui/splitter.js";
import { TabPane, type PaneTab } from "../ui/tabPane.js";
import { ChangesOverview } from "./changesOverview.js";
import { FileExplorer } from "./fileExplorer.js";
import { FileView } from "./fileView.js";
import { OVERVIEW_TAB_ID, ProjectModel } from "./projectModel.js";
import { ReviewPane } from "./reviewPane.js";

export class ProjectScreen implements Screen {
  constructor(
    private readonly reviewerApi: ReviewerApi,
    private readonly project: RecentEntry,
    private readonly topbar: HTMLElement,
  ) {}

  async render(): Promise<HTMLElement> {
    const model = await ProjectModel.load(this.reviewerApi, this.project.path);
    const container = mountView(<ProjectView model={model} />);
    this.topbar.append(mountView(<PaneToggles model={model} />));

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
      ]),
    );
    this.reviewerApi.onSettingsChanged(() => {
      model.reloadSettings().catch((error) => console.error("Applying the settings failed", error));
    });
    this.reviewerApi.onClaudeStep((step) => model.addClaudeStep(step));
    await this.reviewerApi.watchProject(this.project.path);
    this.reviewerApi.onProjectChanged(() => model.requestRefresh());
    return container;
  }
}

function ProjectView({ model }: { model: ProjectModel }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  return (
    <main class={joinClasses("project", model.isReviewPaneVisible && "review-mode")}>
      <header class="project-header">{model.projectPath}</header>
      <div
        class={joinClasses("project-body", !model.isSidebarVisible.value && "sidebar-collapsed")}
        ref={bodyRef}
      >
        <FileExplorer model={model} />
        <SidebarSplitter bodyRef={bodyRef} />
        <TabPane
          tabs={listTabs(model)}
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
