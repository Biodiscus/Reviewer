import { getThreadStatus, type CommentedLine, type CommentTarget, type ReviewMessage, type ReviewThread } from "./reviewComments.js";
import type { DiffLine } from "../reviewerApi";

const DIFF_MARKER_LENGTH = 1;

export interface SuggestionLine {
  kind: "removed" | "added";
  text: string;
}

export interface OpenSuggestion {
  target: CommentTarget;
  suggestion: string;
}

export function findCommentedCode(diffLines: DiffLine[], commentedLine: CommentedLine): string[] {
  const { kind, startNumber, endNumber } = commentedLine;
  return diffLines
    .filter((diffLine) => {
      const lineNumber = findCommentedLineNumber(diffLine, kind);
      return diffLine.kind === kind && lineNumber! >= startNumber && lineNumber! <= endNumber;
    })
    .map((diffLine) => diffLine.text.slice(DIFF_MARKER_LENGTH));
}

export function findLastCommentedRowIndex(diffLines: DiffLine[], commentedLine: CommentedLine): number {
  return diffLines.findIndex((diffLine) => {
    const lineNumber = findCommentedLineNumber(diffLine, commentedLine.kind);
    return diffLine.kind === commentedLine.kind && lineNumber === commentedLine.endNumber;
  });
}

function findCommentedLineNumber(diffLine: DiffLine, kind: CommentedLine["kind"]): number | undefined {
  return kind === "removed" ? diffLine.oldLineNumber : diffLine.newLineNumber;
}

export function diffSuggestion(commentedCode: string[], suggestedCode: string): SuggestionLine[] {
  const suggestedLines = suggestedCode === "" ? [] : suggestedCode.split("\n");
  return [
    ...commentedCode.map((text): SuggestionLine => ({ kind: "removed", text })),
    ...suggestedLines.map((text): SuggestionLine => ({ kind: "added", text })),
  ];
}

export interface SuggestionRequest {
  line: CommentedLine;
  expectedCode: string[];
  suggestion: string;
}

const SUGGESTION_BLOCK = /^```suggestion[^\n]*\n([\s\S]*?)^```[ \t]*$/m;

export function findSuggestion(messages: ReviewMessage[]): string | undefined {
  for (const message of [...messages].reverse()) {
    const block = SUGGESTION_BLOCK.exec(message.text);
    if (block) {
      return block[1].replace(/\n$/, "");
    }
  }
  return undefined;
}

export function findOpenSuggestion(messages: ReviewMessage[]): string | undefined {
  const isWaitingForDecision = getThreadStatus(messages) === "answered";
  return isWaitingForDecision ? findSuggestion([messages.at(-1)!]) : undefined;
}

export function listOpenSuggestions(threads: ReviewThread[]): OpenSuggestion[] {
  return threads.flatMap(({ target, messages }) => {
    const suggestion = findOpenSuggestion(messages);
    return suggestion === undefined ? [] : [{ target, suggestion }];
  });
}

export function validateSuggestionRequest(candidate: unknown): SuggestionRequest {
  const { line, expectedCode, suggestion } = candidate as Partial<SuggestionRequest>;
  const isValidLine =
    (line?.kind === "added" || line?.kind === "context") &&
    Number.isInteger(line.startNumber) &&
    Number.isInteger(line.endNumber) &&
    line.startNumber >= 1 &&
    line.startNumber <= line.endNumber;
  const isValidCode = Array.isArray(expectedCode) && expectedCode.every((text) => typeof text === "string");
  if (!isValidLine || !isValidCode || typeof suggestion !== "string") {
    throw new Error("Rejected a suggestion that is not valid");
  }
  return { line, expectedCode, suggestion };
}

export function applySuggestionToText(fileText: string, request: SuggestionRequest): string {
  const newline = fileText.includes("\r\n") ? "\r\n" : "\n";
  const fileLines = fileText.split(newline);
  const { startNumber, endNumber } = request.line;
  const replacedLines = fileLines.slice(startNumber - 1, endNumber);
  const expectedLines = request.expectedCode.map((text) => text.replace(/\r$/, ""));
  if (replacedLines.join("\n") !== expectedLines.join("\n")) {
    throw new Error("The file changed after this comment was written, so the suggestion was not applied");
  }
  const suggestedLines = request.suggestion === "" ? [] : request.suggestion.split("\n");
  fileLines.splice(startNumber - 1, replacedLines.length, ...suggestedLines);
  return fileLines.join(newline);
}
