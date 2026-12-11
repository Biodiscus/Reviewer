import { IconButton } from "../ui/iconButton.js";
import { h, useEffect, useRef, useState, type RefObject } from "../vendor/preact.js";
import { findMatchRanges, listSearchableCodeLines } from "./codeLineMatches.js";
import { clearMatchHighlights, showMatchHighlights } from "./matchHighlights.js";

interface FindBarProps {
  searchRootRef: RefObject<HTMLElement | null>;
  focusRequest: number;
  onOpenSection: (path: string | undefined) => void;
  onClose: () => void;
}

interface FindResult {
  query: string;
  activeIndex: number;
  totalMatches: number;
}

export function FindBar({ searchRootRef, focusRequest, onOpenSection, onClose }: FindBarProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const queryRef = useRef("");
  const activeIndexRef = useRef(0);
  const [result, setResult] = useState<FindResult>({ query: "", activeIndex: 0, totalMatches: 0 });

  useEffect(() => {
    inputRef.current!.focus();
    inputRef.current!.select();
  }, [focusRequest]);

  useEffect(() => {
    const observer = new MutationObserver(searchAgainAfterPageChange);
    observer.observe(searchRootRef.current!, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      clearMatchHighlights();
    };
  }, []);

  // Highlighting a line replaces its text nodes, which empties the ranges that pointed into them
  function searchAgainAfterPageChange(mutations: MutationRecord[]) {
    const bar = barRef.current;
    // Closing the bar removes it before the observer stops, which reports that removal once more
    if (bar === null) {
      return;
    }
    const isFindBarChange = mutations.every((mutation) => bar.contains(mutation.target));
    if (!isFindBarChange) {
      search(activeIndexRef.current, false);
    }
  }

  function search(requestedIndex: number, shouldScroll: boolean) {
    const codeLines = listSearchableCodeLines(searchRootRef.current!);
    const ranges = findMatchRanges(codeLines, queryRef.current);
    if (ranges.length === 0) {
      clearMatchHighlights();
      setResult({ query: queryRef.current, activeIndex: 0, totalMatches: 0 });
      return;
    }
    const activeIndex = ((requestedIndex % ranges.length) + ranges.length) % ranges.length;
    activeIndexRef.current = activeIndex;
    showMatchHighlights(ranges, activeIndex);
    setResult({ query: queryRef.current, activeIndex, totalMatches: ranges.length });
    if (shouldScroll) {
      goToLine(ranges[activeIndex].startContainer.parentElement!);
    }
  }

  // A collapsed file opens while it holds the active match and closes again when the match moves on
  function goToLine(codeLine: HTMLElement) {
    onOpenSection(codeLine.closest<HTMLElement>("article[data-path]")?.dataset.path);
    requestAnimationFrame(() => codeLine.scrollIntoView({ block: "center" }));
  }

  function searchFor(query: string) {
    queryRef.current = query;
    search(0, true);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter") {
      search(activeIndexRef.current + (event.shiftKey ? -1 : 1), true);
    } else if (event.key === "Escape") {
      onClose();
    }
  }

  return (
    <div class="find-bar" role="search" ref={barRef}>
      <input
        ref={inputRef}
        type="text"
        placeholder="Find in this file"
        aria-label="Find in this file"
        onInput={(event) => searchFor(event.currentTarget.value)}
        onKeyDown={handleKeyDown}
      />
      <span class="find-result">{describeResult(result)}</span>
      <IconButton name="chevronUp" label="Previous match" onClick={() => search(activeIndexRef.current - 1, true)} />
      <IconButton name="chevronDown" label="Next match" onClick={() => search(activeIndexRef.current + 1, true)} />
      <IconButton name="x" label="Close find" onClick={onClose} />
    </div>
  );
}

function describeResult(result: FindResult): string {
  if (result.query === "") {
    return "";
  }
  if (result.totalMatches === 0) {
    return "No results";
  }
  return `${result.activeIndex + 1} of ${result.totalMatches}`;
}
