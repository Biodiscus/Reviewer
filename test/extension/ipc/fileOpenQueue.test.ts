import assert from "node:assert/strict";
import { test } from "node:test";
import { FileOpenQueue } from "../../../src/extension/ipc/fileOpenQueue";

test("a file asked for before the webview loaded is kept until the webview takes it", () => {
  const sentPaths: string[] = [];
  const queue = new FileOpenQueue((path) => sentPaths.push(path));

  queue.open("a.ts");

  assert.deepEqual(sentPaths, []);
  assert.equal(queue.takePending(), "a.ts");
  assert.equal(queue.takePending(), undefined);
});

test("the last file asked for before the webview loaded wins", () => {
  const queue = new FileOpenQueue(() => {});

  queue.open("a.ts");
  queue.open("b.ts");

  assert.equal(queue.takePending(), "b.ts");
});

test("a file asked for after the webview loaded is sent to it", () => {
  const sentPaths: string[] = [];
  const queue = new FileOpenQueue((path) => sentPaths.push(path));
  queue.takePending();

  queue.open("a.ts");

  assert.deepEqual(sentPaths, ["a.ts"]);
});
