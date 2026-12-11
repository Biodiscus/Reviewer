import { useEffect, type RefObject } from "../vendor/preact.js";
import { findScrollContainer } from "./useIsNearViewport.js";

// Fires once, when an element that was on screen has left through the top of its scroll container.
// An element that was jumped over, and so never seen, does not count.
export function useOnScrolledPast(elementRef: RefObject<HTMLElement | null>, onScrolledPast: () => void): void {
  useEffect(() => {
    const element = elementRef.current!;
    let hasBeenSeen = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          hasBeenSeen = true;
          return;
        }
        const isAboveContainer = entry.boundingClientRect.bottom <= entry.rootBounds!.top;
        if (hasBeenSeen && isAboveContainer) {
          observer.disconnect();
          onScrolledPast();
        }
      },
      { root: findScrollContainer(element) },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
}
