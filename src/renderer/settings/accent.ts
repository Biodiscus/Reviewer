import type { Accent } from "../../common/reviewerApi";

export function applyAccent(accent: Accent): void {
  document.documentElement.dataset.accent = accent;
}
