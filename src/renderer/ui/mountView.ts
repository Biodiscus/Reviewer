import { render, type VNode } from "../vendor/preact.js";

// The wrapper only gives Preact a node to render into; display: contents keeps it out of the layout.
export function mountView(view: VNode): HTMLElement {
  const container = document.createElement("div");
  container.className = "view-root";
  render(view, container);
  return container;
}
