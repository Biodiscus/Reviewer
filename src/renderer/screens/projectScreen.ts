import type { RecentEntry } from "../../common/reviewerApi";
import type { Screen } from "../screenNavigator.js";

export class ProjectScreen implements Screen {
  constructor(private readonly project: RecentEntry) {}

  async render(): Promise<HTMLElement> {
    const heading = document.createElement("h1");
    heading.textContent = this.project.path;

    const projectView = document.createElement("main");
    projectView.className = "project";
    projectView.append(heading);
    return projectView;
  }
}
