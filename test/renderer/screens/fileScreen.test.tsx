import assert from "node:assert/strict";
import { test } from "node:test";
import type { EditorHost } from "../../../src/common/ipc/webviewMessages";
import { FileScreen } from "../../../src/renderer/screens/fileScreen.js";
import { settle } from "../support/dom.js";
import { createFakeReviewerApi } from "../support/fakeReviewerApi.js";
import { CHANGED_PATH, DIFF_LINES, PROJECT_PATH } from "../support/project.js";

test("a file screen shows the file's diff and no way to comment", async () => {
  const api = createFakeReviewerApi({ getFullFileDiff: async () => DIFF_LINES });

  const container = await new FileScreen(api, {} as EditorHost, PROJECT_PATH, CHANGED_PATH).render();
  document.body.append(container);
  await settle();

  assert.ok(container.querySelector(".file-view .diff"));
  assert.equal(container.querySelector(".line-comment-button"), null);
});
