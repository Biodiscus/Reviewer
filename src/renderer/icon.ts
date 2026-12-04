const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

export function createIcon(pathData: string): SVGElement {
  const path = document.createElementNS(SVG_NAMESPACE, "path");
  path.setAttribute("d", pathData);

  const icon = document.createElementNS(SVG_NAMESPACE, "svg");
  icon.classList.add("icon");
  icon.setAttribute("viewBox", "0 0 16 16");
  icon.setAttribute("aria-hidden", "true");
  icon.append(path);
  return icon;
}
