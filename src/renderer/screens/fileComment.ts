import { describeElapsedTime } from "../../common/review/elapsedTime.js";
import {
  describeTarget,
  getThreadStatus,
  type CommentTarget,
  type MessageAuthor,
  type ReviewComments,
  type ReviewMessage,
} from "../../common/review/reviewComments.js";
import { createAvatar } from "../ui/avatar.js";
import { createSpan } from "../ui/dom.js";
import { createIcon, createIconButton } from "../ui/icon.js";
import { createMarkdownEditor } from "../markdown/markdownEditor.js";
import { createMarkdownView, renderMarkdown } from "../markdown/markdownView.js";
import { findOpenSuggestion } from "../../common/review/suggestion.js";
import {
  createSuggestionButtons,
  createSuggestionStatusBadge,
  type SuggestionActions,
} from "../review/suggestionButtons.js";
import { findLanguage } from "../review/syntaxHighlight.js";

const REJECTED_SUGGESTION_START = "Rejected your suggestion: ";

const AUTHOR_NAMES: Record<MessageAuthor, string> = { user: "You", claude: "Claude" };

export interface FileCommentControls {
  commentButton: HTMLButtonElement;
  commentPanel: HTMLElement;
  openEditor: () => void;
  startRejection: () => void;
  removeThread: () => void;
  showThread: () => void;
}

export function createFileComment(
  target: CommentTarget,
  review: ReviewComments,
  onCommentChanged: () => void,
  commentedCode: string[],
  suggestionActions: SuggestionActions,
  userAvatarUrl: string | undefined,
): FileCommentControls {
  const commentedLanguage = findLanguage(target.path);
  const replyButton = createIconButton("cornerUpLeft", "Write a reply");

  const replyRow = document.createElement("div");
  replyRow.className = "review-reply";
  replyRow.append(replyButton);

  const thread = document.createElement("div");
  thread.className = "review-thread";

  const { element: markdownEditor, textarea, showWriteTab } = createMarkdownEditor(commentedCode, commentedLanguage);

  const saveButton = createIconButton("check", "Save this comment");
  const cancelButton = createIconButton("x", "Cancel this comment");

  const formActions = document.createElement("div");
  formActions.className = "comment-form-actions";
  formActions.append(saveButton, cancelButton);

  const form = document.createElement("div");
  form.className = "comment-form";
  form.hidden = true;
  form.append(markdownEditor, formActions);

  const collapseButton = createIconButton("chevronDown", "Collapse or expand this thread");
  collapseButton.className = "collapse-button";
  collapseButton.addEventListener("click", () => commentPanel.classList.toggle("collapsed"));

  const removeOutdatedButton = createIconButton("trash2", "Remove this outdated thread");
  removeOutdatedButton.className = "remove-outdated-button";

  const threadStatus = document.createElement("span");

  const panelHeader = document.createElement("div");
  panelHeader.className = "comment-panel-header";
  panelHeader.append(collapseButton, `Review on ${describeTarget(target)}`, threadStatus, removeOutdatedButton);

  const commentPanel = document.createElement("div");
  commentPanel.className = "comment-panel";
  commentPanel.hidden = true;
  commentPanel.append(panelHeader, thread, form);

  const openEditor = () => {
    commentPanel.hidden = false;
    commentPanel.classList.remove("collapsed");
    form.hidden = false;
    replyButton.hidden = true;
    textarea.focus();
  };

  let editedMessageIndex: number | undefined;
  let isRejectingSuggestion = false;

  const startRejection = () => {
    isRejectingSuggestion = true;
    textarea.value = REJECTED_SUGGESTION_START;
    openEditor();
  };

  const editMessage = (messageIndex: number) => {
    editedMessageIndex = messageIndex;
    textarea.value = review.getMessages(target)[messageIndex].text;
    openEditor();
  };

  const removeMessage = (messageIndex: number) => {
    review.removeMessage(target, messageIndex);
    showThread();
    onCommentChanged();
  };

  const createMessageMenu = (messageIndex: number) => {
    const editButton = document.createElement("button");
    editButton.textContent = "Edit";
    const removeButton = document.createElement("button");
    removeButton.textContent = "Remove";

    const menuItems = document.createElement("div");
    menuItems.className = "message-menu-items";
    menuItems.append(editButton, removeButton);

    const menuToggle = document.createElement("summary");
    menuToggle.title = "More actions";
    menuToggle.setAttribute("aria-label", "More actions");
    menuToggle.append(createIcon("ellipsis"));

    const menu = document.createElement("details");
    menu.className = "message-menu";
    menu.append(menuToggle, menuItems);
    menu.addEventListener("focusout", (event) => {
      if (!menu.contains(event.relatedTarget as Node | null)) {
        menu.open = false;
      }
    });

    editButton.addEventListener("click", () => {
      menu.open = false;
      editMessage(messageIndex);
    });
    removeButton.addEventListener("click", () => removeMessage(messageIndex));
    return menu;
  };

  const createStatusBadges = (reviewMessage: ReviewMessage) =>
    reviewMessage.suggestionStatus ? [createSuggestionStatusBadge(reviewMessage.suggestionStatus)] : [];

  const createMessageActions = (reviewMessage: ReviewMessage, messageIndex: number) => {
    if (reviewMessage.author === "user") {
      return [createMessageMenu(messageIndex)];
    }
    const messages = review.getMessages(target);
    const suggestion = findOpenSuggestion(messages);
    const isLatestMessage = messageIndex === messages.length - 1;
    if (suggestion === undefined || !isLatestMessage) {
      return [];
    }
    return createSuggestionButtons(target, suggestion, suggestionActions);
  };

  const createMessage = (reviewMessage: ReviewMessage, messageIndex: number) => {
    const elapsedTime = describeElapsedTime(reviewMessage.createdAt, new Date());
    const pendingBadge = createSpan("pending-badge", "Pending");
    const outdatedBadge = createSpan("outdated-badge", "Outdated");
    outdatedBadge.hidden = !review.isOutdated(target);
    pendingBadge.hidden = !reviewMessage.isPending;

    const messageHeader = document.createElement("div");
    messageHeader.className = "review-comment-header";
    messageHeader.append(
      createAvatar(reviewMessage.author, userAvatarUrl),
      createSpan("review-comment-author", AUTHOR_NAMES[reviewMessage.author]),
      createSpan("review-comment-age", elapsedTime),
      pendingBadge,
      outdatedBadge,
      ...createStatusBadges(reviewMessage),
      ...createMessageActions(reviewMessage, messageIndex),
    );

    const messageView = createMarkdownView();
    renderMarkdown(messageView, reviewMessage.text, commentedCode, commentedLanguage);

    const message = document.createElement("div");
    message.className = "review-comment";
    message.append(messageHeader, messageView);
    return message;
  };

  const showThread = () => {
    const messages = review.getMessages(target);
    thread.replaceChildren(...messages.map(createMessage), replyRow);
    thread.hidden = messages.length === 0;
    commentPanel.hidden = thread.hidden;
    removeOutdatedButton.hidden = !review.isOutdated(target);
    const status = getThreadStatus(messages);
    threadStatus.replaceChildren(...(status ? [createSuggestionStatusBadge(status)] : []));
    replyButton.hidden = false;
    textarea.value = "";
    editedMessageIndex = undefined;
    isRejectingSuggestion = false;
    form.hidden = true;
    showWriteTab();
  };

  const removeThread = () => {
    review.removeThread(target);
    showThread();
    onCommentChanged();
  };

  removeOutdatedButton.addEventListener("click", removeThread);

  const commentButton = createIconButton("messageSquare", `Review on ${describeTarget(target)}`);
  commentButton.addEventListener("click", () => (form.hidden ? openEditor() : showThread()));

  replyButton.addEventListener("click", openEditor);
  cancelButton.addEventListener("click", showThread);

  saveButton.addEventListener("click", () => {
    if (editedMessageIndex === undefined) {
      const messageCount = review.getMessages(target).length;
      review.addMessage(target, textarea.value, new Date());
      const hasAddedReason = review.getMessages(target).length > messageCount;
      if (isRejectingSuggestion && hasAddedReason) {
        review.rejectLatestSuggestion(target);
      }
    } else {
      review.editMessage(target, editedMessageIndex, textarea.value);
    }
    showThread();
    onCommentChanged();
  });

  if (review.getMessages(target).length > 0) {
    showThread();
  }

  return { commentButton, commentPanel, openEditor, startRejection, removeThread, showThread };
}
