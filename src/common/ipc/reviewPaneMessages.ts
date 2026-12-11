import type { ClaudeStep } from "../reviewerApi";
import type { CommentTarget, ReviewThread } from "../review/reviewComments";
import type { OpenChanges } from "../review/suggestion";

export type ClaudeStatus = { kind: "waiting" } | { kind: "done" } | { kind: "failed"; message: string };

export interface ReviewPaneSnapshot {
  threads: ReviewThread[];
  claudeStatus: ClaudeStatus | undefined;
  claudeSteps: ClaudeStep[];
  autoSendDelaySeconds: number | undefined;
}

export type ReviewPaneCommand =
  | { kind: "discard" }
  | { kind: "send"; generalComment: string }
  | { kind: "show"; target: CommentTarget }
  | { kind: "edit"; target: CommentTarget }
  | { kind: "remove"; target: CommentTarget }
  | { kind: "apply"; target: CommentTarget; changes: OpenChanges }
  | { kind: "reject"; target: CommentTarget };
