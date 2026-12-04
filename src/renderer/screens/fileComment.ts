import { describeElapsedTime } from "../../common/elapsedTime.js";
import {
  describeTarget,
  type CommentTarget,
  type MessageAuthor,
  type ReviewComments,
  type ReviewMessage,
} from "../../common/reviewComments.js";
import { createSpan } from "../dom.js";
import { createIcon, createIconButton } from "../icon.js";
import { createMarkdownEditor } from "../markdownEditor.js";
import { createMarkdownView, renderMarkdown } from "../markdownView.js";
import { findLanguage } from "../syntaxHighlight.js";

const AUTHOR_NAMES: Record<MessageAuthor, string> = { user: "You", claude: "Claude" };

export interface FileCommentControls {
  commentButton: HTMLButtonElement;
  commentPanel: HTMLElement;
  openEditor: () => void;
  removeThread: () => void;
  showThread: () => void;
}

export function createFileComment(
  target: CommentTarget,
  review: ReviewComments,
  onCommentChanged: () => void,
  commentedCode: string[],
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

  const panelHeader = document.createElement("div");
  panelHeader.className = "comment-panel-header";
  panelHeader.append(collapseButton, `Review on ${describeTarget(target)}`);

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

  const createMessage = (reviewMessage: ReviewMessage, messageIndex: number) => {
    const elapsedTime = describeElapsedTime(reviewMessage.createdAt, new Date());
    const pendingBadge = createSpan("pending-badge", "Pending");
    const outdatedBadge = createSpan("outdated-badge", "Outdated");
    outdatedBadge.hidden = !review.isOutdated(target);
    pendingBadge.hidden = !reviewMessage.isPending;

    const messageHeader = document.createElement("div");
    messageHeader.className = "review-comment-header";
    messageHeader.append(
      createSpan("review-comment-author", AUTHOR_NAMES[reviewMessage.author]),
      createSpan("review-comment-age", elapsedTime),
      pendingBadge,
      outdatedBadge,
      createMessageMenu(messageIndex),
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
    replyButton.hidden = false;
    textarea.value = "";
    editedMessageIndex = undefined;
    form.hidden = true;
    showWriteTab();
  };

  const removeThread = () => {
    review.removeThread(target);
    showThread();
    onCommentChanged();
  };

  const commentButton = createIconButton("messageSquare", `Review on ${describeTarget(target)}`);
  commentButton.addEventListener("click", () => (form.hidden ? openEditor() : showThread()));

  replyButton.addEventListener("click", openEditor);
  cancelButton.addEventListener("click", showThread);

  saveButton.addEventListener("click", () => {
    if (editedMessageIndex === undefined) {
      review.addMessage(target, textarea.value, new Date());
    } else {
      review.editMessage(target, editedMessageIndex, textarea.value);
    }
    showThread();
    onCommentChanged();
  });

  if (review.getMessages(target).length > 0) {
    showThread();
  }

  return { commentButton, commentPanel, openEditor, removeThread, showThread };
}
