import { ScreenNavigator } from "./screenNavigator.js";
import { ProjectScreen } from "./screens/projectScreen.js";
import { SettingsScreen } from "./screens/settingsScreen.js";
import { WelcomeScreen } from "./screens/welcomeScreen.js";

const screenNavigator = new ScreenNavigator(document.body);
const [latestEntry] = await window.reviewerApi.listRecentEntries();

const startScreen = latestEntry
  ? new ProjectScreen(window.reviewerApi, latestEntry)
  : new WelcomeScreen(window.reviewerApi, screenNavigator);

await screenNavigator.show(startScreen);

window.reviewerApi.onShowSettings(() =>
  screenNavigator.show(new SettingsScreen(window.reviewerApi, screenNavigator, startScreen)),
);
