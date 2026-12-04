import {
  commentKey,
  describeTarget,
  getThreadStatus,
  type ReviewThread,
} from "../../common/review/reviewComments.js";
import { findOpenSuggestion } from "../../common/review/suggestion.js";
import { h, Fragment, useRef } from "../vendor/preact.js";
import { SuggestionButtons, SuggestionStatusBadge } from "../review/suggestionButtons.js";
import { IconButton } from "../ui/iconButton.js";
import { showContextMenu, type ContextMenuItem } from "../ui/contextMenu.js";
import type { ClaudeStatus, ProjectModel } from "./projectModel.js";

export function ReviewPane({ model }: { model: ProjectModel }) {
  const threads = model.review.comments.all;
  return (
    <aside class="review-pane">
      <div class="review-pane-header">
        <h2>{`${threads.length} review(s)`}</h2>
        <div>
          <IconButton name="trash2" label="Discard review" onClick={() => model.discardReview()} />
          <IconButton name="send" label="Send review to Claude" onClick={() => model.submitReview()} />
        </div>
      </div>
      <ul>
        {threads.map((thread) => (
          <ReviewPaneItem key={commentKey(thread.target)} model={model} thread={thread} />
        ))}
      </ul>
      <section class="claude-status">
        <ClaudeStatusMessage status={model.claudeStatus.value} />
      </section>
    </aside>
  );
}

function ReviewPaneItem({ model, thread }: { model: ProjectModel; thread: ReviewThread }) {
  const { target, messages } = thread;
  const replyCount = messages.length - 1;
  const status = getThreadStatus(messages);
  const isWaitingForDecision = status === "answered";
  const suggestion = findOpenSuggestion(messages);
  const menuItems = createThreadMenuItems(model, thread);
  return (
    <li onContextMenu={isWaitingForDecision ? undefined : (event) => showContextMenu(menuItems, event)}>
      <div class="review-pane-comment-header">
        <span class="review-pane-path">{describeTarget(target)}</span>
        <IconButton
          name="messageSquare"
          label={`Replies: ${replyCount}. Go to this thread`}
          onClick={() => model.showComment(target)}
        >
          {String(replyCount)}
        </IconButton>
        {isWaitingForDecision ? (
          suggestion !== undefined && <SuggestionButtons target={target} suggestion={suggestion} actions={model.suggestionActions} />
        ) : (
          <IconButton name="ellipsis" label="More actions" onClick={(event) => showContextMenu(menuItems, event)} />
        )}
      </div>
      {status && <SuggestionStatusBadge status={status} />}
    </li>
  );
}

function createThreadMenuItems(model: ProjectModel, thread: ReviewThread): ContextMenuItem[] {
  const { target } = thread;
  return [
    { label: "Go to comment", run: () => model.showComment(target) },
    { label: "Edit", run: () => model.editComment(target) },
    { label: "Delete", run: () => model.removeThread(target) },
  ];
}

function ClaudeStatusMessage({ status }: { status: ClaudeStatus | undefined }) {
  if (status?.kind === "waiting") {
    return <ClaudeProgress steps={status.steps} />;
  }
  if (status?.kind === "failed") {
    return <p class="claude-status-error">{status.message}</p>;
  }
  return null;
}

function ClaudeProgress({ steps }: { steps: string[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const lastStep = steps.at(-1) ?? "Claude is reading your review…";
  return (
    <>
      <span class="spinner" role="presentation" />
      <span class="claude-last-step">{lastStep}</span>
      <IconButton name="maximize2" label="Show all steps" onClick={() => dialogRef.current?.showModal()} />
      <dialog ref={dialogRef} class="claude-steps">
        <header>
          <h1>Claude is working</h1>
          <IconButton name="x" label="Close" onClick={() => dialogRef.current?.close()} />
        </header>
        <ol>
          {[...steps].reverse().map((step, index) => (
            <li key={steps.length - index}>{step}</li>
          ))}
        </ol>
      </dialog>
    </>
  );
}
