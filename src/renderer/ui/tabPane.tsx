import { h, Fragment, type VNode } from "../vendor/preact.js";
import { IconButton } from "./iconButton.js";

export interface PaneTab {
  id: string;
  label: string;
  title: string;
  isClosable: boolean;
  renderContent: (isHidden: boolean) => VNode;
}

interface TabPaneProps {
  tabs: PaneTab[];
  activeTabId: string;
  isHeaderHidden?: boolean;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
}

export function TabPane({ tabs, activeTabId, isHeaderHidden, onSelectTab, onCloseTab }: TabPaneProps) {
  return (
    <div class="tab-pane">
      {!isHeaderHidden && (
        <div class="tab-pane-header" role="tablist">
          {tabs.map((tab) => (
            <span class="tab-pane-tab" key={tab.id}>
              <button
                role="tab"
                title={tab.title}
                aria-selected={tab.id === activeTabId ? "true" : "false"}
                onClick={() => onSelectTab(tab.id)}
              >
                {tab.label}
              </button>
              {tab.isClosable && <IconButton name="x" label={`Close ${tab.label}`} onClick={() => onCloseTab(tab.id)} />}
            </span>
          ))}
        </div>
      )}
      {tabs.map((tab) => (
        <Fragment key={tab.id}>{tab.renderContent(tab.id !== activeTabId)}</Fragment>
      ))}
    </div>
  );
}
