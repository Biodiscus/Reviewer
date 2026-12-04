import { createIconButton } from "./icon.js";

export interface PaneTab {
  id: string;
  label: string;
  title: string;
  content: HTMLElement;
  isClosable: boolean;
  onShown?: () => void;
}

export interface TabPane {
  element: HTMLElement;
  openTab(tab: PaneTab): void;
  selectTab(id: string): void;
}

interface OpenTab {
  tab: PaneTab;
  tabItem: HTMLElement;
  tabButton: HTMLButtonElement;
}

export function createTabPane(): TabPane {
  const tabList = document.createElement("div");
  tabList.className = "tab-pane-header";
  tabList.setAttribute("role", "tablist");

  const element = document.createElement("div");
  element.className = "tab-pane";
  element.append(tabList);

  const openTabs = new Map<string, OpenTab>();

  function selectTab(id: string): void {
    for (const [openTabId, { tab, tabButton }] of openTabs) {
      tabButton.setAttribute("aria-selected", String(openTabId === id));
      tab.content.hidden = openTabId !== id;
    }
    openTabs.get(id)!.tab.onShown?.();
  }

  function closeTab(id: string): void {
    const { tab, tabItem } = openTabs.get(id)!;
    tabItem.remove();
    tab.content.remove();
    openTabs.delete(id);
    selectTab(openTabs.keys().next().value!);
  }

  function addTab(tab: PaneTab): void {
    const tabButton = document.createElement("button");
    tabButton.setAttribute("role", "tab");
    tabButton.textContent = tab.label;
    tabButton.title = tab.title;
    tabButton.addEventListener("click", () => selectTab(tab.id));

    const tabItem = document.createElement("span");
    tabItem.className = "tab-pane-tab";
    tabItem.append(tabButton);
    if (tab.isClosable) {
      const closeButton = createIconButton("x", `Close ${tab.label}`);
      closeButton.addEventListener("click", () => closeTab(tab.id));
      tabItem.append(closeButton);
    }
    tabList.append(tabItem);
    element.append(tab.content);
    openTabs.set(tab.id, { tab, tabItem, tabButton });
  }

  function openTab(tab: PaneTab): void {
    const existingTab = openTabs.get(tab.id);
    if (existingTab) {
      existingTab.tab.content.replaceWith(tab.content);
      existingTab.tab = tab;
    } else {
      addTab(tab);
    }
    selectTab(tab.id);
  }

  return { element, openTab, selectTab };
}
