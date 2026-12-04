export function createSidebarSplitter(body: HTMLElement): HTMLElement {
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
      const sidebarWidth = event.clientX - body.getBoundingClientRect().left;
      body.style.setProperty("--sidebar-width", `${sidebarWidth}px`);
    }
  });
  splitter.addEventListener("lostpointercapture", () => splitter.classList.remove("dragging"));
  splitter.addEventListener("dblclick", () => body.style.removeProperty("--sidebar-width"));
  return splitter;
}
