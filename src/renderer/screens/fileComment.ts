import { ReviewComments } from "../../common/reviewComments.js";
import { createIconButton, REMOVE_ICON_PATH } from "../icon.js";

const COMMENT_ICON_PATH =
  "M1 2.75C1 1.784 1.784 1 2.75 1h10.5c.966 0 1.75.784 1.75 1.75v7.5A1.75 1.75 0 0 1 13.25 12H9.06l-2.573 2.573A1.458 1.458 0 0 1 4 13.543V12H2.75A1.75 1.75 0 0 1 1 10.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h2a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.749.749 0 0 1 .53-.22h4.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z";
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
  path: string,
  review: ReviewComments,
  onCommentChanged: () => void,
): FileCommentControls {
  const commentText = document.createElement("p");
  const removeButton = createIconButton(REMOVE_ICON_PATH, "Remove this comment");

  const shownComment = document.createElement("div");
  shownComment.className = "review-comment";
  shownComment.hidden = true;
  shownComment.append(commentText, removeButton);

  const textarea = document.createElement("textarea");
  textarea.rows = 3;

  const saveButton = createIconButton(SAVE_ICON_PATH, "Save this comment");
  const cancelButton = createIconButton(CANCEL_ICON_PATH, "Cancel this comment");

  const formActions = document.createElement("div");
  formActions.className = "comment-form-actions";
  formActions.append(saveButton, cancelButton);

  const form = document.createElement("div");
  form.className = "comment-form";
  form.hidden = true;
  form.append(textarea, formActions);

  const commentPanel = document.createElement("div");
  commentPanel.append(shownComment, form);

  const openEditor = () => {
    form.hidden = false;
    textarea.focus();
  };

  const showSavedComment = () => {
    textarea.value = review.getComment(path);
    commentText.textContent = review.getComment(path);
    shownComment.hidden = review.getComment(path) === "";
    form.hidden = true;
  };

  const removeComment = () => {
    review.removeComment(path);
    showSavedComment();
    onCommentChanged();
  };

  const commentButton = createIconButton(COMMENT_ICON_PATH, "Comment on this file");
  commentButton.addEventListener("click", () => {
    form.hidden = !form.hidden;
    textarea.focus();
  });

  cancelButton.addEventListener("click", showSavedComment);
  removeButton.addEventListener("click", removeComment);

  saveButton.addEventListener("click", () => {
    review.setComment(path, textarea.value);
    showSavedComment();
    onCommentChanged();
  });

  return { commentButton, commentPanel, openEditor, showSavedComment, removeComment };
}
