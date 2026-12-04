import { describeElapsedTime } from "../../common/elapsedTime.js";
import {
  describeTarget,
  type CommentTarget,
  type ReviewComments,
  type ReviewMessage,
} from "../../common/reviewComments.js";
import { createSpan } from "../dom.js";
import { COLLAPSE_ICON_PATH, COMMENT_ICON_PATH, createIcon, createIconButton, MENU_ICON_PATH } from "../icon.js";
import { createMarkdownEditor } from "../markdownEditor.js";
import { createMarkdownView, renderMarkdown } from "../markdownView.js";
import { findLanguage } from "../syntaxHighlight.js";

const SAVE_ICON_PATH =
  "M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z";
const CANCEL_ICON_PATH =
  "M6.78 1.97a.75.75 0 0 1 0 1.06L3.81 6h6.44A4.75 4.75 0 0 1 15 10.75v2.5a.75.75 0 0 1-1.5 0v-2.5a3.25 3.25 0 0 0-3.25-3.25H3.81l2.97 2.97a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L1.47 7.28a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z";

const MESSAGE_AUTHOR = "You";

export interface FileCommentControls {
  commentButton: HTMLButtonElement;
  commentPanel: HTMLElement;
  openEditor: () => void;
  removeThread: () => void;
}

export function createFileComment(
  target: CommentTarget,
  review: ReviewComments,
  onCommentChanged: () => void,
  commentedCode: string[],
): FileCommentControls {
  const commentedLanguage = findLanguage(target.path);
  const replyButton = document.createElement("button");
  replyButton.textContent = "Write a reply";

  const replyRow = document.createElement("div");
  replyRow.className = "review-reply";
  replyRow.append(replyButton);

  const thread = document.createElement("div");
  thread.className = "review-thread";

  const { element: markdownEditor, textarea, showWriteTab } = createMarkdownEditor(commentedCode, commentedLanguage);

  const saveButton = createIconButton(SAVE_ICON_PATH, "Save this comment");
  const cancelButton = createIconButton(CANCEL_ICON_PATH, "Cancel this comment");

  const formActions = document.createElement("div");
  formActions.className = "comment-form-actions";
  formActions.append(saveButton, cancelButton);

  const form = document.createElement("div");
  form.className = "comment-form";
  form.hidden = true;
  form.append(markdownEditor, formActions);

  const collapseButton = createIconButton(COLLAPSE_ICON_PATH, "Collapse or expand this thread");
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
    menuToggle.append(createIcon(MENU_ICON_PATH));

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

    const messageHeader = document.createElement("div");
    messageHeader.className = "review-comment-header";
    messageHeader.append(
      createSpan("review-comment-author", MESSAGE_AUTHOR),
      createSpan("review-comment-age", elapsedTime),
      pendingBadge,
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

  const commentButton = createIconButton(COMMENT_ICON_PATH, `Review on ${describeTarget(target)}`);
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

  return { commentButton, commentPanel, openEditor, removeThread };
}
