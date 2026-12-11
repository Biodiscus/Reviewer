import { applyAccent } from "./settings/accent.js";
import { ScreenNavigator } from "./screenNavigator.js";
import { FileScreen } from "./screens/fileScreen.js";
import { createVscodeReviewerApi } from "./vscode/vscodeReviewerApi.js";

const reviewerApi = createVscodeReviewerApi(acquireVsCodeApi(), window);
// The webview sandbox ignores alert(), so errors would vanish
window.alert = (message) => void reviewerApi.showError(String(message));
applyAccent((await reviewerApi.getSettings()).accent);

const screenNavigator = new ScreenNavigator(document.querySelector<HTMLElement>("#screen")!);
const { projectPath, filePath } = document.body.dataset;

await screenNavigator.show(new FileScreen(reviewerApi, reviewerApi, projectPath!, filePath!));
