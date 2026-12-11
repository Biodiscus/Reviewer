import type { Settings } from "../reviewerApi";

export function findAutoSendDelaySeconds(settings: Settings): number | undefined {
  return settings.autoSendReview ? settings.autoSendDelaySeconds : undefined;
}
