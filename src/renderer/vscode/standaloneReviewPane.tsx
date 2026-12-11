import type { ReviewPaneSnapshot } from "../../common/ipc/reviewPaneMessages.js";
import { ReviewPaneView, type ReviewPaneActions } from "../screens/reviewPane.js";
import { h, type Signal } from "../vendor/preact.js";

interface StandaloneReviewPaneProps {
  snapshot: Signal<ReviewPaneSnapshot | undefined>;
  actions: ReviewPaneActions;
}

export function StandaloneReviewPane({ snapshot, actions }: StandaloneReviewPaneProps) {
  const { threads, claudeStatus, claudeSteps, autoSendDelaySeconds } = snapshot.value ?? {
    threads: [],
    claudeStatus: undefined,
    claudeSteps: [],
    autoSendDelaySeconds: undefined,
  };
  return (
    <div class="standalone-review-pane">
      <ReviewPaneView threads={threads} claudeStatus={claudeStatus} claudeSteps={claudeSteps} autoSendDelaySeconds={autoSendDelaySeconds} actions={actions} />
    </div>
  );
}
