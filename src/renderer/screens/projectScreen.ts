import type { ChangedFile, RecentEntry, ReviewerApi } from "../../common/reviewerApi";
import type { Screen } from "../screenNavigator.js";

export class ProjectScreen implements Screen {
  constructor(
    private readonly reviewerApi: ReviewerApi,
    private readonly project: RecentEntry,
  ) {}

  async render(): Promise<HTMLElement> {
    const changedFiles = await this.reviewerApi.listChangedFiles(this.project.path);

    const heading = document.createElement("h1");
    heading.textContent = this.project.path;

    const projectView = document.createElement("main");
    projectView.className = "project";
    projectView.append(heading, createChangedFileList(changedFiles));
    return projectView;
  }
}

function createChangedFileList(changedFiles: ChangedFile[]): HTMLElement {
  if (changedFiles.length === 0) {
    const noChanges = document.createElement("p");
    noChanges.textContent = "No changes.";
    return noChanges;
  }
  const list = document.createElement("ul");
  list.append(...changedFiles.map(createChangedFileItem));
  return list;
}

function createChangedFileItem(changedFile: ChangedFile): HTMLElement {
  const item = document.createElement("li");
  item.textContent = `${changedFile.status} ${changedFile.path}`;
  return item;
}
