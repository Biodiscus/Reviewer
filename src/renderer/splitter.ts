type MeasureWidth = (event: PointerEvent) => number;

export function createSidebarSplitter(body: HTMLElement): HTMLElement {
  return createSplitter(body, "--sidebar-width", (event) => event.clientX - body.getBoundingClientRect().left);
}

export function createReviewPaneSplitter(body: HTMLElement): HTMLElement {
  return createSplitter(body, "--review-pane-width", (event) => body.getBoundingClientRect().right - event.clientX);
}

function createSplitter(body: HTMLElement, widthVariable: string, measureWidth: MeasureWidth): HTMLElement {
  const splitter = document.createElement("div");
  splitter.className = "splitter";
  splitter.setAttribute("role", "separator");
  splitter.setAttribute("aria-orientation", "vertical");

  splitter.addEventListener("pointerdown", (event) => {
    splitter.setPointerCapture(event.pointerId);
    splitter.classList.add("dragging");
  });
  splitter.addEventListener("pointermove", (event) => {
    if (splitter.hasPointerCapture(event.pointerId)) {
      body.style.setProperty(widthVariable, `${measureWidth(event)}px`);
    }
  });
  splitter.addEventListener("lostpointercapture", () => splitter.classList.remove("dragging"));
  splitter.addEventListener("dblclick", () => body.style.removeProperty(widthVariable));
  return splitter;
}
