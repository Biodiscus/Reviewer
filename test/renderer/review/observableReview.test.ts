import assert from "node:assert/strict";
import { test } from "node:test";
import { effect } from "../../../src/renderer/vendor/preact.js";
import { ObservableReview } from "../../../src/renderer/review/observableReview.js";

const TARGET = { path: "a.ts" };

test("a view that reads the comments runs again after every change", () => {
  const review = new ObservableReview();
  const seenCounts: number[] = [];
  effect(() => {
    seenCounts.push(review.comments.count);
  });

  review.change((comments) => comments.addMessage(TARGET, "One", new Date()));
  review.change((comments) => comments.removeThread(TARGET));

  assert.deepEqual(seenCounts, [0, 1, 0]);
});

test("change returns what the update returns", () => {
  const review = new ObservableReview();

  const removedTargets = review.change((comments) => comments.discardRepliesToPendingMessages());

  assert.deepEqual(removedTargets, []);
});
