import type { EditorHost } from "../../common/ipc/webviewMessages.js";
import type { ReviewerApi } from "../../common/reviewerApi";
import type { Screen } from "../screenNavigator.js";
import { mountView } from "../ui/mountView.js";
import { h } from "../vendor/preact.js";
import { FileView } from "./fileView.js";
import { ProjectModel } from "./projectModel.js";

// One file's diff and history in an editor tab of its own; commenting stays in the changes panel
export class FileScreen implements Screen {
  constructor(
    private readonly reviewerApi: ReviewerApi,
    private readonly editorHost: EditorHost,
    private readonly projectPath: string,
    private readonly filePath: string,
  ) {}

  async render(): Promise<HTMLElement> {
    const model = await ProjectModel.load(this.reviewerApi, this.projectPath);
    model.openFileInEditor = (path) =>
      this.editorHost.openFileInEditor(path).catch((error) => window.alert((error as Error).message));
    await model.openFileTab(this.filePath);
    return mountView(
      <main class="project">
        <div class="project-body sidebar-collapsed">
          <div class="tab-pane">
            <FileView model={model} path={this.filePath} isHidden={false} isReadOnly />
          </div>
        </div>
      </main>,
    );
  }
}
