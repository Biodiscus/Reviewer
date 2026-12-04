import type { RecentEntry } from "../common/reviewerApi";
import { applyAccent } from "./settings/accent.js";
import { ScreenNavigator } from "./screenNavigator.js";
import { SettingsDialog } from "./settings/settingsDialog.js";
import { ProjectScreen } from "./screens/projectScreen.js";
import { WelcomeScreen } from "./screens/welcomeScreen.js";
import { keepTitleBarColorsInSync } from "./settings/titleBarColors.js";

applyAccent((await window.reviewerApi.getSettings()).accent);

const screenNavigator = new ScreenNavigator(document.querySelector<HTMLElement>("#screen")!);
const project = readProjectFromUrl();

const startScreen = project
  ? new ProjectScreen(window.reviewerApi, project)
  : new WelcomeScreen(window.reviewerApi, screenNavigator);

await screenNavigator.show(startScreen);
keepTitleBarColorsInSync(window.reviewerApi, document.querySelector<HTMLElement>(".topbar")!);

for (const menuButton of document.querySelectorAll<HTMLElement>(".topbar button")) {
  menuButton.addEventListener("click", () => {
    const { left, bottom } = menuButton.getBoundingClientRect();
    window.reviewerApi.showMenu(menuButton.innerText, Math.round(left), Math.round(bottom));
  });
}

const settingsDialog = new SettingsDialog(window.reviewerApi);
window.reviewerApi.onShowSettings(() => settingsDialog.open());

function readProjectFromUrl(): RecentEntry | undefined {
  const parameters = new URLSearchParams(window.location.search);
  const projectPath = parameters.get("path");
  const kind = parameters.get("kind") as RecentEntry["kind"];
  return projectPath ? { path: projectPath, kind } : undefined;
}
