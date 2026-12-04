import { act } from "preact/test-utils";
import { render } from "../../../src/renderer/vendor/preact.js";

// act() also runs the effects, which Preact otherwise delays until after the next animation frame.
export function mount(view: Parameters<typeof render>[0]): HTMLElement {
  const container = document.createElement("div");
  document.body.append(container);
  act(() => render(view, container));
  return container;
}

export async function settle(): Promise<void> {
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
}

export function pasteInto(textarea: HTMLTextAreaElement, content: { text?: string; image?: File }): ClipboardEvent {
  const clipboardData = new DataTransfer();
  // A real clipboard answers an empty string for missing text, happy-dom answers undefined.
  clipboardData.setData("text/plain", content.text ?? "");
  if (content.image !== undefined) {
    clipboardData.items.add(content.image);
  }
  const pasteEvent = new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true });
  textarea.dispatchEvent(pasteEvent);
  return pasteEvent;
}

export function pressKey(key: string, modifiers: KeyboardEventInit = {}): void {
  document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...modifiers }));
}
