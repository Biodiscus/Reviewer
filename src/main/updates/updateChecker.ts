import { dialog, shell } from "electron";
import type { UpdateCheckResult } from "../../common/reviewerApi";
import { isNewerVersion } from "../../common/updates/versionComparison";

const LATEST_RELEASE_API_URL = "https://api.github.com/repos/Biodiscus/Reviewer/releases/latest";
const LATEST_RELEASE_PAGE_URL = "https://github.com/Biodiscus/Reviewer/releases/latest";
const DOWNLOAD_BUTTON_INDEX = 0;
const LATER_BUTTON_INDEX = 1;

export class UpdateChecker {
  constructor(readonly currentVersion: string) {}

  async askToInstallNewerRelease(): Promise<UpdateCheckResult> {
    const latestVersion = await this.fetchLatestVersion();
    const isNewerVersionAvailable = isNewerVersion(latestVersion, this.currentVersion);
    if (isNewerVersionAvailable) {
      await this.offerDownload(latestVersion);
    }
    return { latestVersion, isNewerVersionAvailable };
  }

  private async offerDownload(latestVersion: string): Promise<void> {
    const answer = await dialog.showMessageBox({
      type: "info",
      message: `Reviewer ${latestVersion} is available`,
      detail: `You are using ${this.currentVersion}. Download the new version and install it.`,
      buttons: ["Download", "Later"],
      defaultId: DOWNLOAD_BUTTON_INDEX,
      cancelId: LATER_BUTTON_INDEX,
    });
    if (answer.response === DOWNLOAD_BUTTON_INDEX) {
      await shell.openExternal(LATEST_RELEASE_PAGE_URL);
    }
  }

  private async fetchLatestVersion(): Promise<string> {
    const response = await fetch(LATEST_RELEASE_API_URL, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) {
      throw new Error(`GitHub answered ${response.status} when asking for the latest release`);
    }
    const release = (await response.json()) as { tag_name: string };
    return release.tag_name;
  }
}
