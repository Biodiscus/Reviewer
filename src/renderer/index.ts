import type { RecentEntry } from "../common/reviewerApi";
import { applyAccent } from "./settings/accent.js";
import { ScreenNavigator } from "./screenNavigator.js";
import { SettingsDialog } from "./settings/settingsDialog.js";
import { ProjectScreen } from "./screens/projectScreen.js";
import { WelcomeScreen } from "./screens/welcomeScreen.js";
import { keepTitleBarColorsInSync } from "./settings/titleBarColors.js";

// macOS has a native menu bar and traffic lights at the top left, so the in-window menu is hidden there
document.documentElement.classList.toggle("mac", navigator.userAgent.includes("Macintosh"));

applyAccent((await window.reviewerApi.getSettings()).accent);

const screenNavigator = new ScreenNavigator(document.querySelector<HTMLElement>("#screen")!);
const project = readProjectFromUrl();
const topbar = document.querySelector<HTMLElement>(".topbar")!;

const startScreen = project
  ? new ProjectScreen(window.reviewerApi, project, topbar)
  : new WelcomeScreen(window.reviewerApi);

await screenNavigator.show(startScreen);
keepTitleBarColorsInSync(window.reviewerApi, topbar);

for (const menuButton of topbar.querySelectorAll<HTMLElement>(":scope > button")) {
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
