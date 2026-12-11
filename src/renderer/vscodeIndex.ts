import { applyAccent } from "./settings/accent.js";
import { ScreenNavigator } from "./screenNavigator.js";
import { ProjectScreen } from "./screens/projectScreen.js";
import { createVscodeReviewerApi } from "./vscode/vscodeReviewerApi.js";

const reviewerApi = createVscodeReviewerApi(acquireVsCodeApi(), window);
// The webview sandbox ignores alert(), so errors would vanish
window.alert = (message) => void reviewerApi.showError(String(message));
applyAccent((await reviewerApi.getSettings()).accent);

const screenNavigator = new ScreenNavigator(document.querySelector<HTMLElement>("#screen")!);
// The editor draws no top bar, so nothing is shown in this one
const unusedTopbar = document.createElement("header");
const projectPath = document.body.dataset.projectPath!;

await screenNavigator.show(new ProjectScreen(reviewerApi, { path: projectPath, kind: "folder" }, unusedTopbar, reviewerApi));
