import { toAccelerator } from "../common/settings/keymap.js";
import type { Keymap, KeymapAction } from "../common/reviewerApi";

export function listenForShortcuts(
  view: HTMLElement,
  getKeymap: () => Keymap,
  handlers: Map<KeymapAction, () => void | Promise<void>>,
): void {
  function handleKeyDown(event: KeyboardEvent): void {
    // Screens have no teardown hook, so the listener removes itself once its view is replaced.
    if (!view.isConnected) {
      document.removeEventListener("keydown", handleKeyDown);
      return;
    }
    const accelerator = toAccelerator(event);
    const keymap = getKeymap();
    for (const [action, handler] of handlers) {
      if (keymap[action] === accelerator) {
        event.preventDefault();
        Promise.resolve(handler()).catch((error) => console.error(`Shortcut ${action} failed`, error));
        return;
      }
    }
  }
  document.addEventListener("keydown", handleKeyDown);
}
