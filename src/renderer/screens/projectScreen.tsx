import type { RecentEntry, ReviewerApi } from "../../common/reviewerApi";
import { h, useRef, useState } from "../vendor/preact.js";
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
  ) {}

  async render(): Promise<HTMLElement> {
    const model = await ProjectModel.load(this.reviewerApi, this.project.path);
    const container = mountView(<ProjectView model={model} />);

    listenForShortcuts(
      container,
      () => model.settings.value.keymap,
      new Map([
        ["nextFile", () => model.selectAdjacentFile(1)],
        ["previousFile", () => model.selectAdjacentFile(-1)],
      ]),
    );
    this.reviewerApi.onSettingsChanged(() => {
      model.reloadSettings().catch((error) => console.error("Applying the settings failed", error));
    });
    await this.reviewerApi.watchProject(this.project.path);
    this.reviewerApi.onProjectChanged(() => model.requestRefresh());
    return container;
  }
}

function ProjectView({ model }: { model: ProjectModel }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const hasReview = model.review.comments.count > 0;
  return (
    <main class={joinClasses("project", hasReview && "review-mode")}>
      <header class="project-header">
        <IconButton
          name="panelLeft"
          label="Show or hide the file list"
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        />
        {model.projectPath}
      </header>
      <div class={joinClasses("project-body", isSidebarCollapsed && "sidebar-collapsed")} ref={bodyRef}>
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
