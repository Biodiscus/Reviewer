import { ScreenNavigator } from "./screenNavigator.js";
import { ProjectScreen } from "./screens/projectScreen.js";
import { WelcomeScreen } from "./screens/welcomeScreen.js";

const screenNavigator = new ScreenNavigator(document.body);
const [latestEntry] = await window.reviewerApi.listRecentEntries();

if (latestEntry) {
  await screenNavigator.show(new ProjectScreen(window.reviewerApi, latestEntry));
} else {
  await screenNavigator.show(new WelcomeScreen(window.reviewerApi, screenNavigator));
}
