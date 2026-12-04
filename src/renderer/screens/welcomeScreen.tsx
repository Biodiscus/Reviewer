import type { RecentEntry, ReviewerApi } from "../../common/reviewerApi";
import { h, signal, type Signal } from "../vendor/preact.js";
import { IconButton } from "../ui/iconButton.js";
import { mountView } from "../ui/mountView.js";
import type { Screen } from "../screenNavigator.js";

export class WelcomeScreen implements Screen {
  constructor(private readonly reviewerApi: ReviewerApi) {}

  async render(): Promise<HTMLElement> {
    const recentEntries = signal(await this.reviewerApi.listRecentEntries());
    const openAndRefresh = async (open: () => Promise<void>) => {
      await open();
      recentEntries.value = await this.reviewerApi.listRecentEntries();
    };

    return mountView(
      <main class="welcome">
        <h1>Reviewer</h1>
        <div class="welcome-actions">
          <IconButton
            name="folderOpen"
            label="Open folder"
            class="primary"
            onClick={() => openAndRefresh(() => this.reviewerApi.openFolder())}
          >
            Open folder
          </IconButton>
          <IconButton
            name="file"
            label="Open file"
            onClick={() => openAndRefresh(() => this.reviewerApi.openFile())}
          >
            Open file
          </IconButton>
        </div>
        <h2>Recent</h2>
        <RecentList recentEntries={recentEntries} />
      </main>,
    );
  }
}

function RecentList({ recentEntries }: { recentEntries: Signal<RecentEntry[]> }) {
  if (recentEntries.value.length === 0) {
    return <p class="empty-state">Nothing opened yet.</p>;
  }
  return (
    <ul>
      {recentEntries.value.map((entry) => (
        <li>
          <span>{entry.path}</span>
        </li>
      ))}
    </ul>
  );
}
