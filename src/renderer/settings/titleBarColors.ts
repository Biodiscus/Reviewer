import type { ReviewerApi } from "../../common/reviewerApi";

const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

export function keepTitleBarColorsInSync(reviewerApi: ReviewerApi, topbar: HTMLElement): void {
  const sendColors = () => {
    const { backgroundColor, color } = getComputedStyle(topbar);
    return reviewerApi.setTitleBarColors({ color: backgroundColor, symbolColor: color });
  };
  window.matchMedia(DARK_SCHEME_QUERY).addEventListener("change", sendColors);
  void sendColors();
}
