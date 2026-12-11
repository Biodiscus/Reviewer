import type { ClaudeStatus } from "../ipc/reviewPaneMessages";

const PANEL_TITLE = "Reviewer";

const STATUS_LABELS: Record<ClaudeStatus["kind"], string> = {
  waiting: "working",
  done: "done",
  failed: "failed",
};

export function describePanelTitle(status: ClaudeStatus | undefined): string {
  if (!status) {
    return PANEL_TITLE;
  }
  return `${PANEL_TITLE} (${STATUS_LABELS[status.kind]})`;
}
