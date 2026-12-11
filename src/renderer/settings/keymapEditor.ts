import { DEFAULT_KEYMAP, describeAccelerator, KEYMAP_ACTIONS, toAccelerator } from "../../common/settings/keymap.js";
import type { Keymap, KeymapAction } from "../../common/reviewerApi";
import { createIconButton } from "../ui/icon.js";

const IS_MAC = navigator.userAgent.includes("Macintosh");

function describeForThisSystem(accelerator: string): string {
  return describeAccelerator(accelerator, IS_MAC);
}

const ACTION_LABELS: Record<KeymapAction, string> = {
  openFile: "Open file",
  openFolder: "Open folder",
  showSettings: "Show settings",
  nextFile: "Next changed file",
  previousFile: "Previous changed file",
  closeSettings: "Close settings",
  undo: "Undo",
  redo: "Redo",
  sendReview: "Send review to Claude",
  applySuggestion: "Apply the suggestion",
  rejectSuggestion: "Reject the suggestion",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  resetZoom: "Reset zoom",
  find: "Find in the open file",
};

export function createKeymapEditor(initialKeymap: Keymap, onChange: (keymap: Keymap) => Promise<void>): HTMLElement {
  const keymap = { ...initialKeymap };
  const errorMessage = document.createElement("p");
  errorMessage.className = "keymap-error";

  async function bind(action: KeymapAction, accelerator: string, input: HTMLInputElement): Promise<void> {
    const conflictingAction = KEYMAP_ACTIONS.find((other) => other !== action && keymap[other] === accelerator);
    if (conflictingAction) {
      errorMessage.textContent = `${describeForThisSystem(accelerator)} is already used by "${ACTION_LABELS[conflictingAction]}"`;
      return;
    }
    errorMessage.textContent = "";
    keymap[action] = accelerator;
    input.value = describeForThisSystem(accelerator);
    await onChange({ ...keymap });
  }

  function createRow(action: KeymapAction): HTMLElement {
    const input = document.createElement("input");
    input.readOnly = true;
    input.value = describeForThisSystem(keymap[action]);
    input.addEventListener("keydown", async (event) => {
      const accelerator = toAccelerator(event);
      if (!accelerator) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      await bind(action, accelerator, input);
    });

    const resetButton = createIconButton("rotateCcw", "Reset to the default key");
    resetButton.type = "button";
    resetButton.addEventListener("click", () => bind(action, DEFAULT_KEYMAP[action], input));

    const row = document.createElement("div");
    row.className = "keymap-row";
    row.append(ACTION_LABELS[action], input, resetButton);
    return row;
  }

  const editor = document.createElement("div");
  editor.append(...KEYMAP_ACTIONS.map(createRow), errorMessage);
  return editor;
}
