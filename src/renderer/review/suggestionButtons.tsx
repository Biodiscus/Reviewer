import type { CommentTarget, ThreadStatus } from "../../common/review/reviewComments.js";
import { h, Fragment } from "../vendor/preact.js";
import { IconButton } from "../ui/iconButton.js";

export interface SuggestionActions {
  apply: (target: CommentTarget, suggestion: string) => void;
  reject: (target: CommentTarget) => void;
}

interface SuggestionButtonsProps {
  target: CommentTarget;
  suggestion: string;
  actions: SuggestionActions;
}

export function SuggestionButtons({ target, suggestion, actions }: SuggestionButtonsProps) {
  const canApply = target.line?.kind === "added";
  return (
    <>
      {canApply && (
        <IconButton
          name="check"
          label="Apply the suggestion"
          class="apply-suggestion-button"
          onClick={() => actions.apply(target, suggestion)}
        />
      )}
      <IconButton
        name="x"
        label="Reject the suggestion"
        class="reject-suggestion-button"
        onClick={() => actions.reject(target)}
      />
    </>
  );
}

const STATUS_BADGES: Record<ThreadStatus, { className: string; label: string }> = {
  accepted: { className: "badge badge-success", label: "Accepted" },
  rejected: { className: "badge badge-danger", label: "Rejected" },
  answered: { className: "badge badge-info", label: "Claude replied" },
};

export function SuggestionStatusBadge({ status }: { status: ThreadStatus }) {
  const { className, label } = STATUS_BADGES[status];
  return <span class={className}>{label}</span>;
}
