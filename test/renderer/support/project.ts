import { commentKey, type CommentTarget } from "../../../src/common/review/reviewComments";
import type { Attachment, ChangedFile, DiffLine, ReviewerApi } from "../../../src/common/reviewerApi";
import { ProjectModel } from "../../../src/renderer/screens/projectModel.js";
import { createFakeReviewerApi, type FakeReviewerApi } from "./fakeReviewerApi.js";

export const PROJECT_PATH = "/projects/demo";
export const CHANGED_PATH = "src/app.ts";

export const CHANGED_FILE: ChangedFile = { path: CHANGED_PATH, status: "M" };

export const DIFF_LINES: DiffLine[] = [
  { kind: "header", text: "diff --git a/src/app.ts b/src/app.ts" },
  { kind: "hunk", text: "@@ -1,2 +1,2 @@" },
  { kind: "context", text: "const name = 'reviewer';", oldLineNumber: 1, newLineNumber: 1 },
  { kind: "removed", text: "const count = 1;", oldLineNumber: 2 },
  { kind: "added", text: "const count = 2;", newLineNumber: 2 },
];

export const FILE_TARGET: CommentTarget = { path: CHANGED_PATH };

export const ADDED_LINE_TARGET: CommentTarget = {
  path: CHANGED_PATH,
  line: { kind: "added", startNumber: 2, endNumber: 2 },
};

export async function loadProjectModel(
  overrides: Partial<ReviewerApi> = {},
): Promise<{ model: ProjectModel; api: FakeReviewerApi }> {
  const api = createFakeReviewerApi({
    listChangedFiles: async () => [CHANGED_FILE],
    getFileDiff: async () => DIFF_LINES,
    getFullFileDiff: async () => DIFF_LINES,
    ...overrides,
  });
  const model = await ProjectModel.load(api, PROJECT_PATH);
  await model.loadChanges();
  return { model, api };
}

export async function addComment(
  model: ProjectModel,
  target: CommentTarget,
  text: string,
  attachments: Attachment[] = [],
): Promise<void> {
  model.openEditor(target);
  const draft = model.drafts.value.get(commentKey(target))!;
  draft.text.value = text;
  draft.attachments.value = attachments;
  model.saveDraft(target);
}
