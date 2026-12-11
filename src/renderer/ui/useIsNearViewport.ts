import { useEffect, useState, type RefObject } from "../vendor/preact.js";

// One screen height above and below, so what is about to scroll into view is ready before it shows
const VIEWPORT_MARGIN = "100% 0px";

// Stays true once the element has come near, so what was shown is never taken away again
export function useIsNearViewport(elementRef: RefObject<HTMLElement | null>): boolean {
  const [isNear, setIsNear] = useState(false);

  useEffect(() => {
    const element = elementRef.current!;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNear(true);
          observer.disconnect();
        }
      },
      { root: findScrollContainer(element), rootMargin: VIEWPORT_MARGIN },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return isNear;
}

// The margin only widens the root, so the root has to be the box that scrolls the element and not the window
export function findScrollContainer(element: HTMLElement): HTMLElement | null {
  for (let ancestor = element.parentElement; ancestor !== null; ancestor = ancestor.parentElement) {
    const { overflowY } = getComputedStyle(ancestor);
    if (overflowY === "auto" || overflowY === "scroll") {
      return ancestor;
    }
  }
  return null;
}
