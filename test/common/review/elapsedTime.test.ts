import assert from "node:assert/strict";
import { test } from "node:test";
import { describeElapsedTime } from "../../../src/common/review/elapsedTime";

const now = new Date("2026-12-04T12:00:00Z");

function minutesBeforeNow(minutes: number): Date {
  return new Date(now.getTime() - minutes * 60_000);
}

test("less than a minute ago is just now", () => {
  assert.equal(describeElapsedTime(minutesBeforeNow(0), now), "just now");
});

test("minutes are counted up to an hour", () => {
  assert.equal(describeElapsedTime(minutesBeforeNow(3), now), "3m ago");
  assert.equal(describeElapsedTime(minutesBeforeNow(59), now), "59m ago");
});

test("hours are counted up to a day", () => {
  assert.equal(describeElapsedTime(minutesBeforeNow(60), now), "1h ago");
  assert.equal(describeElapsedTime(minutesBeforeNow(23 * 60 + 59), now), "23h ago");
});

test("days are counted after a day", () => {
  assert.equal(describeElapsedTime(minutesBeforeNow(24 * 60), now), "1d ago");
  assert.equal(describeElapsedTime(minutesBeforeNow(5 * 24 * 60), now), "5d ago");
});
