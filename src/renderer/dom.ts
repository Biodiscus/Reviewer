export function createSpan(className: string, text: string): HTMLElement {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}

export function createSpinner(): HTMLElement {
  const spinner = document.createElement("span");
  spinner.className = "spinner";
  spinner.setAttribute("role", "presentation");
  return spinner;
}
