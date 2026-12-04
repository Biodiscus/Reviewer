import { ScreenNavigator } from "./screenNavigator.js";
import { WelcomeScreen } from "./screens/welcomeScreen.js";

const screenNavigator = new ScreenNavigator(document.body);
screenNavigator.show(new WelcomeScreen(window.reviewerApi, screenNavigator));
