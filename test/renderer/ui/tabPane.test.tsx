import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { h } from "../../../src/renderer/vendor/preact.js";
import { TabPane, type PaneTab } from "../../../src/renderer/ui/tabPane.js";
import { mount } from "../support/dom.js";

function createTab(id: string, isClosable: boolean): PaneTab {
  return {
    id,
    label: `Tab ${id}`,
    title: `Title ${id}`,
    isClosable,
    renderContent: (isHidden) => <section class="content" data-id={id} hidden={isHidden} />,
  };
}

function mountTabs(activeTabId: string) {
  const onSelectTab = mock.fn();
  const onCloseTab = mock.fn();
  const container = mount(
    <TabPane
      tabs={[createTab("a", false), createTab("b", true)]}
      activeTabId={activeTabId}
      onSelectTab={onSelectTab}
      onCloseTab={onCloseTab}
    />,
  );
  return { container, onSelectTab, onCloseTab };
}

test("every tab is listed with its label and title", () => {
  const { container } = mountTabs("a");

  const tabs = [...container.querySelectorAll<HTMLElement>("[role=tab]")];
  assert.deepEqual(
    tabs.map((tab) => [tab.textContent, tab.title]),
    [
      ["Tab a", "Title a"],
      ["Tab b", "Title b"],
    ],
  );
});

test("only the active tab is selected and shows its content", () => {
  const { container } = mountTabs("b");

  const selected = [...container.querySelectorAll("[role=tab]")].map((tab) => tab.getAttribute("aria-selected"));
  const hidden = [...container.querySelectorAll<HTMLElement>(".content")].map((content) => content.hidden);
  assert.deepEqual(selected, ["false", "true"]);
  assert.deepEqual(hidden, [true, false]);
});

test("clicking a tab selects it", () => {
  const { container, onSelectTab } = mountTabs("a");

  container.querySelectorAll<HTMLElement>("[role=tab]")[1].click();

  assert.deepEqual(onSelectTab.mock.calls[0].arguments, ["b"]);
});

test("only closable tabs have a close button", () => {
  const { container, onCloseTab } = mountTabs("a");

  assert.equal(container.querySelector('[aria-label="Close Tab a"]'), null);
  container.querySelector<HTMLElement>('[aria-label="Close Tab b"]')!.click();

  assert.deepEqual(onCloseTab.mock.calls[0].arguments, ["b"]);
});

test("a hidden header leaves only the content of the tabs", () => {
  const container = mount(
    <TabPane tabs={[createTab("a", false)]} activeTabId="a" isHeaderHidden onSelectTab={mock.fn()} onCloseTab={mock.fn()} />,
  );

  assert.equal(container.querySelector('[role="tablist"]'), null);
  assert.ok(container.querySelector(".content"));
});
