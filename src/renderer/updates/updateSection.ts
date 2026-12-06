import type { ReviewerApi } from "../../common/reviewerApi";
import { createIconButton } from "../ui/icon.js";

export function createUpdateSection(reviewerApi: ReviewerApi): HTMLElement {
  const version = document.createElement("span");
  const status = document.createElement("span");
  status.className = "update-check-status";
  const checkButton = createIconButton("refreshCw", "Check for updates");
  checkButton.type = "button";

  async function checkForUpdates(): Promise<void> {
    status.textContent = "Checking…";
    checkButton.disabled = true;
    try {
      const result = await reviewerApi.checkForUpdates();
      status.textContent = result.isNewerVersionAvailable
        ? `Version ${result.latestVersion} is available`
        : "You are up to date";
    } catch (error) {
      status.textContent = `Could not check for updates: ${(error as Error).message}`;
    } finally {
      checkButton.disabled = false;
    }
  }

  checkButton.addEventListener("click", checkForUpdates);
  reviewerApi.getAppVersion().then((appVersion) => (version.textContent = `Version ${appVersion}`));

  const row = document.createElement("div");
  row.className = "update-check";
  row.append(version, status, checkButton);
  return row;
}
