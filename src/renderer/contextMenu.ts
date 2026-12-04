export interface ContextMenuItem {
  label: string;
  run: () => void;
}

export function showContextMenu(items: ContextMenuItem[], event: MouseEvent): void {
  event.preventDefault();
  const menu = document.createElement("div");
  menu.className = "context-menu";
  menu.setAttribute("role", "menu");

  const close = () => {
    menu.remove();
    document.removeEventListener("pointerdown", closeOnOutsidePointer, true);
    document.removeEventListener("keydown", closeOnEscape, true);
    window.removeEventListener("blur", close);
  };
  const closeOnOutsidePointer = (pointerEvent: PointerEvent) => {
    if (!menu.contains(pointerEvent.target as Node)) {
      close();
    }
  };
  const closeOnEscape = (keyboardEvent: KeyboardEvent) => {
    if (keyboardEvent.key === "Escape") {
      close();
    }
  };

  for (const item of items) {
    const button = document.createElement("button");
    button.textContent = item.label;
    button.setAttribute("role", "menuitem");
    button.addEventListener("click", () => {
      close();
      item.run();
    });
    menu.append(button);
  }

  document.body.append(menu);
  menu.style.left = `${Math.min(event.clientX, window.innerWidth - menu.offsetWidth)}px`;
  menu.style.top = `${Math.min(event.clientY, window.innerHeight - menu.offsetHeight)}px`;
  document.addEventListener("pointerdown", closeOnOutsidePointer, true);
  document.addEventListener("keydown", closeOnEscape, true);
  window.addEventListener("blur", close);
}
