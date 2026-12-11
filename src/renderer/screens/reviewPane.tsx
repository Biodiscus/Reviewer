import { findAutoSendDelaySeconds } from "../../common/settings/autoSend.js";
import type { ClaudeStatus } from "../../common/ipc/reviewPaneMessages.js";
import {
  commentKey,
  type CommentTarget,
  describeTarget,
  getThreadStatus,
  type ReviewThread,
} from "../../common/review/reviewComments.js";
import { findOpenChanges } from "../../common/review/suggestion.js";
import { h, Fragment, useRef, useState, type RefObject } from "../vendor/preact.js";
import { SuggestionButtons, SuggestionStatusBadge, type SuggestionActions } from "../review/suggestionButtons.js";
import { HighlightedCode } from "../review/highlightedCode.js";
import { findLanguage } from "../review/syntaxHighlight.js";
import { useHighlightLanguage } from "../review/useHighlightLanguage.js";
import { joinClasses } from "../ui/classNames.js";
import { Icon, IconButton } from "../ui/iconButton.js";
import type { IconName } from "../icons/lucide.js";
import { showContextMenu, type ContextMenuItem } from "../ui/contextMenu.js";
import type { ClaudeStep } from "../../common/reviewerApi";
import type { ProjectModel } from "./projectModel.js";
import { SendReviewPopover } from "./sendReviewPopover.js";

export interface ReviewPaneActions {
  discardReview(): void;
  sendReview(generalComment: string): void;
  showComment(target: CommentTarget): void;
  editComment(target: CommentTarget): void;
  removeThread(target: CommentTarget): void;
  suggestionActions: SuggestionActions;
}

interface ReviewPaneViewProps {
  threads: ReviewThread[];
  claudeStatus: ClaudeStatus | undefined;
  claudeSteps: ClaudeStep[];
  autoSendDelaySeconds: number | undefined;
  actions: ReviewPaneActions;
}

export function ReviewPane({ model }: { model: ProjectModel }) {
  return (
    <ReviewPaneView
      threads={model.review.comments.all}
      claudeStatus={model.claudeStatus.value}
      claudeSteps={model.claudeSteps.value}
      autoSendDelaySeconds={findAutoSendDelaySeconds(model.settings.value)}
      actions={model}
    />
  );
}

export function ReviewPaneView({ threads, claudeStatus, claudeSteps, autoSendDelaySeconds, actions }: ReviewPaneViewProps) {
  const stepsDialogRef = useRef<HTMLDialogElement>(null);
  const [isSendPopoverOpen, setIsSendPopoverOpen] = useState(false);
  return (
    <aside class="review-pane">
      <div class="review-pane-header">
        <h2>{`${threads.length} review(s)`}</h2>
        <div>
          <IconButton name="trash2" label="Discard review" onClick={() => actions.discardReview()} />
          <IconButton name="send" label="Send review to Claude" onClick={() => setIsSendPopoverOpen(!isSendPopoverOpen)} />
        </div>
      </div>
      {isSendPopoverOpen && (
        <SendReviewPopover
          autoSendDelaySeconds={autoSendDelaySeconds}
          onSend={(generalComment) => actions.sendReview(generalComment)}
          onClose={() => setIsSendPopoverOpen(false)}
        />
      )}
      <ul>
        {threads.map((thread) => (
          <ReviewPaneItem key={commentKey(thread.target)} actions={actions} thread={thread} />
        ))}
      </ul>
      <section class="claude-status">
        <ClaudeStatusMessage
          status={claudeStatus}
          steps={claudeSteps}
          onShowSteps={() => stepsDialogRef.current?.showModal()}
        />
      </section>
      <ClaudeStepsDialog dialogRef={stepsDialogRef} status={claudeStatus} steps={claudeSteps} />
    </aside>
  );
}

function ReviewPaneItem({ actions, thread }: { actions: ReviewPaneActions; thread: ReviewThread }) {
  const { target, messages } = thread;
  const replyCount = messages.length - 1;
  const status = getThreadStatus(messages);
  const isWaitingForDecision = status === "answered";
  const changes = findOpenChanges(messages);
  const menuItems = createThreadMenuItems(actions, thread);
  return (
    <li onContextMenu={isWaitingForDecision ? undefined : (event) => showContextMenu(menuItems, event)}>
      <div class="review-pane-comment-header">
        <span class="review-pane-path">{describeTarget(target)}</span>
        <IconButton
          name="messageSquare"
          label={`Replies: ${replyCount}. Go to this thread`}
          onClick={() => actions.showComment(target)}
        >
          {String(replyCount)}
        </IconButton>
        {isWaitingForDecision ? (
          changes !== undefined && <SuggestionButtons target={target} changes={changes} actions={actions.suggestionActions} />
        ) : (
          <IconButton name="ellipsis" label="More actions" onClick={(event) => showContextMenu(menuItems, event)} />
        )}
      </div>
      {status && <SuggestionStatusBadge status={status} />}
    </li>
  );
}

function createThreadMenuItems(actions: ReviewPaneActions, thread: ReviewThread): ContextMenuItem[] {
  const { target } = thread;
  return [
    { label: "Go to comment", run: () => actions.showComment(target) },
    { label: "Edit", run: () => actions.editComment(target) },
    { label: "Delete", run: () => actions.removeThread(target) },
  ];
}

function ClaudeStatusMessage({
  status,
  steps,
  onShowSteps,
}: {
  status: ClaudeStatus | undefined;
  steps: ClaudeStep[];
  onShowSteps: () => void;
}) {
  if (status?.kind === "waiting") {
    return <ClaudeProgress steps={steps} onShowSteps={onShowSteps} />;
  }
  if (status?.kind === "failed") {
    return <p class="claude-status-error">{status.message}</p>;
  }
  return null;
}

function ClaudeProgress({ steps, onShowSteps }: { steps: ClaudeStep[]; onShowSteps: () => void }) {
  const lastReadableStep = steps.filter((step) => step.kind === "text" || step.kind === "tool").at(-1);
  return (
    <>
      <span class="spinner" role="presentation" />
      <span class="claude-last-step">{lastReadableStep?.text ?? "Claude is reading your review…"}</span>
      <IconButton name="maximize2" label="Show all steps" onClick={onShowSteps} />
    </>
  );
}

interface ClaudeStepsDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>;
  status: ClaudeStatus | undefined;
  steps: ClaudeStep[];
}

function ClaudeStepsDialog({ dialogRef, status, steps }: ClaudeStepsDialogProps) {
  return (
    <dialog ref={dialogRef} class="claude-steps">
      <header>
        <h1>Claude's steps</h1>
        <ClaudeRunState status={status} />
        <IconButton name="x" label="Close" onClick={() => dialogRef.current?.close()} />
      </header>
      <ol>
        {steps
          .map((step, index) => <ClaudeStepRow key={index} step={step} sourcePath={findSourcePath(steps[index - 1], step)} />)
          .reverse()}
      </ol>
    </dialog>
  );
}

function findSourcePath(previousStep: ClaudeStep | undefined, step: ClaudeStep): string | undefined {
  if (step.kind !== "toolResult" || previousStep?.kind !== "tool") {
    return undefined;
  }
  return previousStep.text.split(" ").find((word) => findLanguage(word) !== undefined);
}

function ClaudeStepRow({ step, sourcePath }: { step: ClaudeStep; sourcePath: string | undefined }) {
  const [isCollapsed, setIsCollapsed] = useState(true);
  return (
    <li class={joinClasses(`claude-step-${step.kind}`, isCollapsed && "collapsed")}>
      <Icon name={STEP_ICONS[step.kind]} />
      <ClaudeStepText step={step} sourcePath={sourcePath} />
      <IconButton
        name={isCollapsed ? "chevronDown" : "chevronUp"}
        label={isCollapsed ? "Expand this step" : "Collapse this step"}
        onClick={() => setIsCollapsed(!isCollapsed)}
      />
    </li>
  );
}

function ClaudeRunState({ status }: { status: ClaudeStatus | undefined }) {
  if (status?.kind === "waiting") {
    return (
      <span class="claude-run-state" role="status">
        <span class="spinner" role="presentation" />
        Working…
      </span>
    );
  }
  if (status?.kind === "done") {
    return (
      <span class="claude-run-state" role="status">
        <Icon name="check" />
        Done
      </span>
    );
  }
  if (status?.kind === "failed") {
    return <span class="claude-run-state" role="status">Failed</span>;
  }
  return null;
}

const STEP_ICONS: Record<ClaudeStep["kind"], IconName> = {
  text: "messageSquare",
  thinking: "sparkles",
  tool: "wrench",
  toolResult: "cornerUpLeft",
};

function ClaudeStepText({ step, sourcePath }: { step: ClaudeStep; sourcePath: string | undefined }) {
  const language = useHighlightLanguage(sourcePath ?? "");
  if (step.kind === "toolResult" && language !== undefined) {
    return (
      <span class="claude-step-text">
        {step.text.split("\n").map((line, index) => (
          <Fragment key={index}>
            {index > 0 && "\n"}
            <HighlightedCode code={line} language={language} />
          </Fragment>
        ))}
      </span>
    );
  }
  if (step.kind !== "tool") {
    return <span class="claude-step-text">{step.text}</span>;
  }
  const [toolName, ...toolDetail] = step.text.split(" ");
  return (
    <span class="claude-step-text">
      <span class="badge">{toolName}</span> {toolDetail.join(" ")}
    </span>
  );
}
