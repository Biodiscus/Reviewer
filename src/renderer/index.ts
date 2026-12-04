import type { ReviewerApi } from "../reviewerApi";
import { ScreenNavigator } from "./screen.js";
import { WelcomeScreen } from "./welcomeScreen.js";

const reviewerApi: ReviewerApi = (window as unknown as { reviewerApi: ReviewerApi }).reviewerApi;

const screenNavigator = new ScreenNavigator(document.body);
screenNavigator.show(new WelcomeScreen(reviewerApi, screenNavigator));
