import type { RecentEntry } from "../common/reviewerApi";
import { ScreenNavigator } from "./screenNavigator.js";
import { ProjectScreen } from "./screens/projectScreen.js";
import { SettingsScreen } from "./screens/settingsScreen.js";
import { WelcomeScreen } from "./screens/welcomeScreen.js";
import { keepTitleBarColorsInSync } from "./titleBarColors.js";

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

window.reviewerApi.onShowSettings(() =>
  screenNavigator.show(new SettingsScreen(window.reviewerApi, screenNavigator, startScreen)),
);

function readProjectFromUrl(): RecentEntry | undefined {
  const parameters = new URLSearchParams(window.location.search);
  const projectPath = parameters.get("path");
  const kind = parameters.get("kind") as RecentEntry["kind"];
  return projectPath ? { path: projectPath, kind } : undefined;
}
