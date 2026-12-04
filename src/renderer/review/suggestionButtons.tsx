import type { CommentTarget, ThreadStatus } from "../../common/review/reviewComments.js";
import { canApplyChanges, type OpenChanges } from "../../common/review/suggestion.js";
import { h, Fragment } from "../vendor/preact.js";
import { IconButton } from "../ui/iconButton.js";

export interface SuggestionActions {
  apply: (target: CommentTarget, changes: OpenChanges) => void;
  reject: (target: CommentTarget) => void;
}

interface SuggestionButtonsProps {
  target: CommentTarget;
  changes: OpenChanges;
  actions: SuggestionActions;
}

export function SuggestionButtons({ target, changes, actions }: SuggestionButtonsProps) {
  return (
    <>
      {canApplyChanges(target, changes) && (
        <IconButton
          name="check"
          label="Apply the suggestion"
          class="apply-suggestion-button"
          onClick={() => actions.apply(target, changes)}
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
