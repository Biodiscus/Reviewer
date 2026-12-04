import { describeTarget, type CommentTarget, type ReviewComments } from "../../common/reviewComments.js";
import { COMMENT_ICON_PATH, createIconButton, REMOVE_ICON_PATH } from "../icon.js";
import { createMarkdownEditor } from "../markdownEditor.js";
import { createMarkdownView, renderMarkdown } from "../markdownView.js";
import { findLanguage } from "../syntaxHighlight.js";

const SAVE_ICON_PATH =
  "M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z";
const CANCEL_ICON_PATH =
  "M6.78 1.97a.75.75 0 0 1 0 1.06L3.81 6h6.44A4.75 4.75 0 0 1 15 10.75v2.5a.75.75 0 0 1-1.5 0v-2.5a3.25 3.25 0 0 0-3.25-3.25H3.81l2.97 2.97a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L1.47 7.28a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z";

export interface FileCommentControls {
  commentButton: HTMLButtonElement;
  commentPanel: HTMLElement;
  openEditor: () => void;
  showSavedComment: () => void;
  removeComment: () => void;
}

export function createFileComment(
  target: CommentTarget,
  review: ReviewComments,
  onCommentChanged: () => void,
  commentedCode: string[],
): FileCommentControls {
  const commentedLanguage = findLanguage(target.path);
  const commentView = createMarkdownView();
  const removeButton = createIconButton(REMOVE_ICON_PATH, "Remove this comment");

  const shownComment = document.createElement("div");
  shownComment.className = "review-comment";
  shownComment.hidden = true;
  shownComment.append(commentView, removeButton);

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

  const commentPanel = document.createElement("div");
  commentPanel.append(shownComment, form);

  const openEditor = () => {
    form.hidden = false;
    textarea.focus();
  };

  const showSavedComment = () => {
    textarea.value = review.getComment(target);
    renderMarkdown(commentView, review.getComment(target), commentedCode, commentedLanguage);
    shownComment.hidden = review.getComment(target) === "";
    form.hidden = true;
    showWriteTab();
  };

  const removeComment = () => {
    review.removeComment(target);
    showSavedComment();
    onCommentChanged();
  };

  const commentButton = createIconButton(COMMENT_ICON_PATH, `Comment on ${describeTarget(target)}`);
  commentButton.addEventListener("click", () => {
    form.hidden = !form.hidden;
    textarea.focus();
  });

  cancelButton.addEventListener("click", showSavedComment);
  removeButton.addEventListener("click", removeComment);

  saveButton.addEventListener("click", () => {
    review.setComment(target, textarea.value);
    showSavedComment();
    onCommentChanged();
  });

  return { commentButton, commentPanel, openEditor, showSavedComment, removeComment };
}
