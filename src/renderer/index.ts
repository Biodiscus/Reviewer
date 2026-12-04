import { ScreenNavigator } from "./screenNavigator.js";
import { ProjectScreen } from "./screens/projectScreen.js";
import { SettingsScreen } from "./screens/settingsScreen.js";
import { WelcomeScreen } from "./screens/welcomeScreen.js";

const screenNavigator = new ScreenNavigator(document.querySelector<HTMLElement>("#screen")!);
const [latestEntry] = await window.reviewerApi.listRecentEntries();

const startScreen = latestEntry
  ? new ProjectScreen(window.reviewerApi, latestEntry)
  : new WelcomeScreen(window.reviewerApi, screenNavigator);

await screenNavigator.show(startScreen);

for (const menuButton of document.querySelectorAll<HTMLElement>(".topbar button")) {
  menuButton.addEventListener("click", () => {
    const { left, bottom } = menuButton.getBoundingClientRect();
    window.reviewerApi.showMenu(menuButton.innerText, Math.round(left), Math.round(bottom));
  });
}

window.reviewerApi.onShowSettings(() =>
  screenNavigator.show(new SettingsScreen(window.reviewerApi, screenNavigator, startScreen)),
);
