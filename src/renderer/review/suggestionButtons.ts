import type { CommentTarget, ThreadStatus } from "../../common/review/reviewComments.js";
import { createSpan } from "../ui/dom.js";
import { createIconButton } from "../ui/icon.js";

export interface SuggestionActions {
  apply: (target: CommentTarget, suggestion: string) => void;
  reject: (target: CommentTarget) => void;
}

export function createSuggestionButtons(
  target: CommentTarget,
  suggestion: string,
  actions: SuggestionActions,
): HTMLButtonElement[] {
  const rejectButton = createIconButton("x", "Reject the suggestion");
  rejectButton.className = "reject-suggestion-button";
  rejectButton.addEventListener("click", () => actions.reject(target));
  if (target.line?.kind !== "added") {
    return [rejectButton];
  }
  const applyButton = createIconButton("check", "Apply the suggestion");
  applyButton.className = "apply-suggestion-button";
  applyButton.addEventListener("click", () => actions.apply(target, suggestion));
  return [applyButton, rejectButton];
}

const STATUS_BADGES: Record<ThreadStatus, { className: string; label: string }> = {
  accepted: { className: "badge badge-success", label: "Accepted" },
  rejected: { className: "badge badge-danger", label: "Rejected" },
  answered: { className: "badge badge-info", label: "Claude replied" },
};

export function createSuggestionStatusBadge(status: ThreadStatus): HTMLElement {
  const { className, label } = STATUS_BADGES[status];
  return createSpan(className, label);
}
