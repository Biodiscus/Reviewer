import { findMatchOffsets } from "../../common/search/textMatches.js";

const CODE_LINE_SELECTOR = ".diff-line .line-text";
const HIDDEN_TAB_SELECTOR = "[hidden]";

export function listSearchableCodeLines(root: ParentNode): Element[] {
  const codeLines = Array.from(root.querySelectorAll(CODE_LINE_SELECTOR));
  return codeLines.filter((codeLine) => codeLine.closest(HIDDEN_TAB_SELECTOR) === null);
}

export function findMatchRanges(codeLines: Element[], query: string): Range[] {
  return codeLines.flatMap((codeLine) => findRangesInLine(codeLine, query));
}

// A line is searched as one text, because syntax highlighting splits it over many elements
function findRangesInLine(codeLine: Element, query: string): Range[] {
  const textNodes = listTextNodes(codeLine);
  const lineText = textNodes.map((textNode) => textNode.data).join("");
  return findMatchOffsets(lineText, query).map((start) => {
    const range = document.createRange();
    const startPosition = locate(textNodes, start, "start");
    const endPosition = locate(textNodes, start + query.length, "end");
    range.setStart(startPosition.node, startPosition.offset);
    range.setEnd(endPosition.node, endPosition.offset);
    return range;
  });
}

function listTextNodes(element: Element): Text[] {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) {
    textNodes.push(walker.currentNode as Text);
  }
  return textNodes;
}

interface TextPosition {
  node: Text;
  offset: number;
}

// An end that falls on the border of two nodes belongs to the first, a start to the second
function locate(textNodes: Text[], lineOffset: number, side: "start" | "end"): TextPosition {
  let nodeStart = 0;
  for (const node of textNodes) {
    const nodeEnd = nodeStart + node.length;
    const isInNode = side === "start" ? lineOffset < nodeEnd : lineOffset <= nodeEnd;
    if (isInNode) {
      return { node, offset: lineOffset - nodeStart };
    }
    nodeStart = nodeEnd;
  }
  throw new Error(`Offset ${lineOffset} is outside the text of the line`);
}
