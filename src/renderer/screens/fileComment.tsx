import { describeElapsedTime } from "../../common/review/elapsedTime.js";
import {
  commentKey,
  describeTarget,
  getThreadStatus,
  type CommentTarget,
  type MessageAuthor,
  type ReviewMessage,
} from "../../common/review/reviewComments.js";
import { findCommentedCode, findOpenChanges } from "../../common/review/suggestion.js";
import { h, useEffect, useMemo, useRef, useState } from "../vendor/preact.js";
import { MarkdownEditor } from "../markdown/markdownEditor.js";
import { MarkdownView } from "../markdown/markdownView.js";
import { AttachmentList } from "../review/attachmentList.js";
import { SuggestionButtons, SuggestionStatusBadge } from "../review/suggestionButtons.js";
import { useHighlightLanguage } from "../review/useHighlightLanguage.js";
import { Avatar } from "../ui/avatar.js";
import { joinClasses } from "../ui/classNames.js";
import { Icon, IconButton } from "../ui/iconButton.js";
import type { ProjectModel } from "./projectModel.js";

const AUTHOR_NAMES: Record<MessageAuthor, string> = { user: "You", claude: "Claude" };

interface FileCommentProps {
  model: ProjectModel;
  target: CommentTarget;
}

export function FileCommentButton({ model, target }: FileCommentProps) {
  return (
    <IconButton
      name="messageSquare"
      label={`Review on ${describeTarget(target)}`}
      onClick={() => model.toggleEditor(target)}
    />
  );
}

export function FileComment({ model, target }: FileCommentProps) {
  const key = commentKey(target);
  const review = model.review.comments;
  const messages = review.getMessages(target);
  const draft = model.drafts.value.get(key);
  const isCollapsed = model.collapsedThreadKeys.value.has(key);
  const revealRequest = model.revealRequest.value;
  const panelRef = useRef<HTMLDivElement>(null);

  const allLines = model.findAllLines(target.path);
  const commentedCode = useMemo(
    () => (target.line ? findCommentedCode(allLines, target.line) : []),
    [allLines, key],
  );
  const commentedLanguage = useHighlightLanguage(target.path);

  useEffect(() => {
    if (revealRequest?.kind === "thread" && commentKey(revealRequest.target) === key) {
      panelRef.current?.scrollIntoView();
      model.revealRequest.value = undefined;
    }
  }, [revealRequest]);

  if (messages.length === 0 && !draft) {
    return null;
  }
  const status = getThreadStatus(messages);
  const isAppliedAndCollapsed = isCollapsed && status === "accepted";
  return (
    <div class={joinClasses("comment-panel", isCollapsed && "collapsed", isAppliedAndCollapsed && "applied")} ref={panelRef}>
      <div class="comment-panel-header">
        <IconButton
          name="chevronDown"
          label="Collapse or expand this thread"
          class="collapse-button"
          onClick={() => model.toggleThreadCollapsed(target)}
        />
        Review on {describeTarget(target)}
        <span>{status && <SuggestionStatusBadge status={status} />}</span>
        {review.isOutdated(target) && (
          <IconButton
            name="trash2"
            label="Remove this outdated thread"
            class="remove-outdated-button"
            onClick={() => model.removeThread(target)}
          />
        )}
      </div>
      {messages.length > 0 && (
        <div class="review-thread">
          {messages.map((message, messageIndex) => (
            <ReviewMessageView
              model={model}
              target={target}
              message={message}
              messageIndex={messageIndex}
              commentedCode={commentedCode}
              commentedLanguage={commentedLanguage}
            />
          ))}
          <div class="review-reply">
            {!draft && <IconButton name="cornerUpLeft" label="Write a reply" onClick={() => model.openEditor(target)} />}
          </div>
        </div>
      )}
      {draft && (
        <div class="comment-form">
          <MarkdownEditor
            text={draft.text}
            attachments={draft.attachments}
            commentedCode={commentedCode}
            commentedLanguage={commentedLanguage}
            savePastedImage={(image) => model.savePastedImage(image)}
            chooseAttachments={() => model.chooseAttachments()}
          />
          <div class="comment-form-actions">
            <IconButton name="check" label="Save this comment" onClick={() => model.saveDraft(target)} />
            <IconButton name="x" label="Cancel this comment" onClick={() => model.closeEditor(target)} />
          </div>
        </div>
      )}
    </div>
  );
}

interface ReviewMessageViewProps extends FileCommentProps {
  message: ReviewMessage;
  messageIndex: number;
  commentedCode: string[];
  commentedLanguage: string | undefined;
}

function ReviewMessageView({
  model,
  target,
  message,
  messageIndex,
  commentedCode,
  commentedLanguage,
}: ReviewMessageViewProps) {
  return (
    <div class="review-comment">
      <div class="review-comment-header">
        <Avatar author={message.author} userAvatarUrl={model.userAvatarUrl.value} />
        <span class="review-comment-author">{AUTHOR_NAMES[message.author]}</span>
        <span class="review-comment-age">{describeElapsedTime(message.createdAt, new Date())}</span>
        {message.isPending && <span class="pending-badge">Pending</span>}
        {model.review.comments.isOutdated(target) && <span class="outdated-badge">Outdated</span>}
        {message.suggestionStatus && <SuggestionStatusBadge status={message.suggestionStatus} />}
        <MessageActions model={model} target={target} message={message} messageIndex={messageIndex} />
      </div>
      <MarkdownView markdown={message.text} commentedCode={commentedCode} commentedLanguage={commentedLanguage} />
      <AttachmentList attachments={message.attachments} />
    </div>
  );
}

interface MessageActionsProps extends FileCommentProps {
  message: ReviewMessage;
  messageIndex: number;
}

function MessageActions({ model, target, message, messageIndex }: MessageActionsProps) {
  if (message.author === "user") {
    return (
      <MessageMenu
        onEdit={() => model.editMessage(target, messageIndex)}
        onRemove={() => model.removeMessage(target, messageIndex)}
      />
    );
  }
  const messages = model.review.comments.getMessages(target);
  const changes = findOpenChanges(messages);
  const isLatestMessage = messageIndex === messages.length - 1;
  if (changes === undefined || !isLatestMessage) {
    return null;
  }
  return <SuggestionButtons target={target} changes={changes} actions={model.suggestionActions} />;
}

function MessageMenu({ onEdit, onRemove }: { onEdit: () => void; onRemove: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <details
      class="message-menu"
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
      onFocusOut={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsOpen(false);
        }
      }}
    >
      <summary title="More actions" aria-label="More actions">
        <Icon name="ellipsis" />
      </summary>
      <div class="message-menu-items">
        <button
          onClick={() => {
            setIsOpen(false);
            onEdit();
          }}
        >
          Edit
        </button>
        <button onClick={onRemove}>Remove</button>
      </div>
    </details>
  );
}
