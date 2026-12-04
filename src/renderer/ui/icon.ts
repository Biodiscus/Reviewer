import { LUCIDE_ICONS, type IconName } from "../icons/lucide.js";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
export const ICON_VIEW_BOX = "0 0 24 24";

export type { IconName };

export function createIcon(name: IconName): SVGElement {
  const icon = document.createElementNS(SVG_NAMESPACE, "svg");
  icon.classList.add("icon");
  icon.setAttribute("viewBox", ICON_VIEW_BOX);
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = LUCIDE_ICONS[name];
  return icon;
}

export function createIconButton(name: IconName, label: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.title = label;
  button.setAttribute("aria-label", label);
  button.append(createIcon(name));
  return button;
}
