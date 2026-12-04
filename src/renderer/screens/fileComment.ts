import { ReviewComments } from "../../common/reviewComments.js";
import { createIcon } from "../icon.js";

const COMMENT_ICON_PATH =
  "M1 2.75C1 1.784 1.784 1 2.75 1h10.5c.966 0 1.75.784 1.75 1.75v7.5A1.75 1.75 0 0 1 13.25 12H9.06l-2.573 2.573A1.458 1.458 0 0 1 4 13.543V12H2.75A1.75 1.75 0 0 1 1 10.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h2a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.749.749 0 0 1 .53-.22h4.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z";

export interface FileCommentControls {
  commentButton: HTMLButtonElement;
  commentPanel: HTMLElement;
}

export function createFileComment(
  path: string,
  review: ReviewComments,
  onCommentPlaced: () => void,
): FileCommentControls {
  const shownComment = document.createElement("p");
  shownComment.className = "review-comment";

  const textarea = document.createElement("textarea");
  textarea.rows = 3;

  const saveButton = document.createElement("button");
  saveButton.textContent = "Save";

  const form = document.createElement("div");
  form.className = "comment-form";
  form.hidden = true;
  form.append(textarea, saveButton);

  const commentPanel = document.createElement("div");
  commentPanel.append(shownComment, form);

  const commentButton = document.createElement("button");
  commentButton.title = "Comment";
  commentButton.setAttribute("aria-label", "Comment");
  commentButton.append(createIcon(COMMENT_ICON_PATH));
  commentButton.addEventListener("click", () => {
    form.hidden = !form.hidden;
    textarea.focus();
  });

  saveButton.addEventListener("click", () => {
    review.setComment(path, textarea.value);
    textarea.value = review.getComment(path);
    shownComment.textContent = review.getComment(path);
    form.hidden = true;
    onCommentPlaced();
  });

  return { commentButton, commentPanel };
}
