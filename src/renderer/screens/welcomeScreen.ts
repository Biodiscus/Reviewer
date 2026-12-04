import type { RecentEntry, ReviewerApi } from "../../common/reviewerApi";
import type { Screen, ScreenNavigator } from "../screenNavigator.js";

export class WelcomeScreen implements Screen {
  constructor(
    private readonly reviewerApi: ReviewerApi,
    private readonly screenNavigator: ScreenNavigator,
  ) {}

  async render(): Promise<HTMLElement> {
    const recentEntries = await this.reviewerApi.listRecentEntries();

    const welcome = document.createElement("main");
    welcome.className = "welcome";
    welcome.append(
      createElement("h1", "Reviewer"),
      this.createOpenButtons(),
      createElement("h2", "Recent"),
      createRecentList(recentEntries),
    );
    return welcome;
  }

  private createOpenButtons(): HTMLElement {
    const buttons = document.createElement("div");
    buttons.className = "welcome-actions";
    buttons.append(
      this.createButton("Open Folder", () => this.reviewerApi.openFolder()),
      this.createButton("Open File", () => this.reviewerApi.openFile()),
    );
    return buttons;
  }

  private createButton(label: string, open: () => Promise<void>): HTMLButtonElement {
    const button = createElement("button", label);
    button.addEventListener("click", async () => {
      await open();
      await this.screenNavigator.show(this);
    });
    return button;
  }
}

function createRecentList(recentEntries: RecentEntry[]): HTMLElement {
  if (recentEntries.length === 0) {
    return createElement("p", "Nothing opened yet.");
  }
  const list = document.createElement("ul");
  list.append(...recentEntries.map(createRecentItem));
  return list;
}

function createRecentItem(entry: RecentEntry): HTMLElement {
  const item = document.createElement("li");
  item.append(createElement("span", entry.path));
  return item;
}

function createElement<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  text: string,
): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}
