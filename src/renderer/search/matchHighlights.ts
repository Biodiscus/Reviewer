const MATCH_HIGHLIGHT = "find-match";
const ACTIVE_MATCH_HIGHLIGHT = "find-active-match";

export function showMatchHighlights(ranges: Range[], activeIndex: number): void {
  const otherRanges = ranges.filter((_range, index) => index !== activeIndex);
  CSS.highlights.set(MATCH_HIGHLIGHT, new Highlight(...otherRanges));
  CSS.highlights.set(ACTIVE_MATCH_HIGHLIGHT, new Highlight(...ranges.slice(activeIndex, activeIndex + 1)));
}

export function clearMatchHighlights(): void {
  CSS.highlights.delete(MATCH_HIGHLIGHT);
  CSS.highlights.delete(ACTIVE_MATCH_HIGHLIGHT);
}
