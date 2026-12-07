import assert from "node:assert/strict";
import { test } from "node:test";
import { RequestRouter } from "../../../src/extension/ipc/requestRouter";

test("a request is answered with the result of the handler for its channel", async () => {
  const router = new RequestRouter({ "git:get-file-diff": async (projectPath, filePath) => `${projectPath}:${filePath}` });

  const reply = await router.handle({ requestId: 7, channel: "git:get-file-diff", args: ["/project", "a.ts"] });

  assert.deepEqual(reply, { requestId: 7, result: "/project:a.ts" });
});

test("a failing handler is answered with its error message", async () => {
  const router = new RequestRouter({
    "settings:get": async () => {
      throw new Error("disk is full");
    },
  });

  const reply = await router.handle({ requestId: 1, channel: "settings:get", args: [] });

  assert.deepEqual(reply, { requestId: 1, errorMessage: "disk is full" });
});

test("a channel without a handler is answered with an error", async () => {
  const router = new RequestRouter({});

  const reply = await router.handle({ requestId: 2, channel: "dialog:open-folder", args: [] });

  assert.deepEqual(reply, { requestId: 2, errorMessage: '"dialog:open-folder" is not supported in VS Code' });
});
