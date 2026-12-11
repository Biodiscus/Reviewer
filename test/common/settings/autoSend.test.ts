import assert from "node:assert/strict";
import { test } from "node:test";
import { findAutoSendDelaySeconds } from "../../../src/common/settings/autoSend";
import { DEFAULT_SETTINGS } from "../../../src/common/settings/settings";

test("the delay is the configured number of seconds when auto send is on", () => {
  const settings = { ...DEFAULT_SETTINGS, autoSendReview: true, autoSendDelaySeconds: 25 };

  assert.equal(findAutoSendDelaySeconds(settings), 25);
});

test("there is no delay when auto send is off", () => {
  const settings = { ...DEFAULT_SETTINGS, autoSendReview: false, autoSendDelaySeconds: 25 };

  assert.equal(findAutoSendDelaySeconds(settings), undefined);
});
