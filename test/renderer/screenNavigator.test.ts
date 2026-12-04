import assert from "node:assert/strict";
import { test } from "node:test";
import { ScreenNavigator, type Screen } from "../../src/renderer/screenNavigator.js";

function createScreen(text: string): Screen {
  return {
    render: async () => {
      const view = document.createElement("main");
      view.textContent = text;
      return view;
    },
  };
}

test("showing a screen puts its view in the container", async () => {
  const container = document.createElement("div");

  await new ScreenNavigator(container).show(createScreen("welcome"));

  assert.equal(container.textContent, "welcome");
});

test("showing another screen replaces the previous one", async () => {
  const container = document.createElement("div");
  const navigator = new ScreenNavigator(container);

  await navigator.show(createScreen("welcome"));
  await navigator.show(createScreen("project"));

  assert.equal(container.children.length, 1);
  assert.equal(container.textContent, "project");
});
