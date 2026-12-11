import type { ClaudeStep, ClaudeStepKind } from "../reviewerApi";

const STRUCTURED_OUTPUT_TOOL = "StructuredOutput";
const TOOL_DETAIL_KEYS = ["description", "file_path", "pattern", "command", "path"];
const MAX_TOOL_RESULT_CHARACTERS = 1000;
const STEP_MESSAGE_TYPES = ["assistant", "user"];

interface ResultPart {
  text?: string;
}

interface MessageBlock {
  type: string;
  text?: string;
  thinking?: string;
  name?: string;
  input?: Record<string, unknown>;
  content?: string | ResultPart[];
}

export function describeClaudeSteps(streamLine: string): ClaudeStep[] {
  const message = JSON.parse(streamLine);
  if (!STEP_MESSAGE_TYPES.includes(message.type)) {
    return [];
  }
  const blocks: MessageBlock[] = message.message.content;
  return blocks.map(describeBlock).filter((step) => step !== undefined);
}

function describeBlock(block: MessageBlock): ClaudeStep | undefined {
  switch (block.type) {
    case "text":
      return createStep("text", block.text);
    case "thinking":
      return createStep("thinking", block.thinking);
    case "tool_use":
      return block.name === STRUCTURED_OUTPUT_TOOL ? undefined : createStep("tool", describeToolCall(block));
    case "tool_result":
      return createStep("toolResult", truncate(readToolResultText(block.content ?? "")));
    default:
      return undefined;
  }
}

function createStep(kind: ClaudeStepKind, text: string | undefined): ClaudeStep | undefined {
  const trimmedText = text?.trim();
  return trimmedText ? { kind, text: trimmedText } : undefined;
}

function describeToolCall(block: MessageBlock): string {
  return `${block.name} ${findToolDetail(block.input ?? {})}`;
}

function findToolDetail(input: Record<string, unknown>): string {
  const detailKeys = TOOL_DETAIL_KEYS.filter((key) => typeof input[key] === "string");
  return detailKeys.map((key) => input[key]).join(" ");
}

function readToolResultText(content: string | ResultPart[]): string {
  if (typeof content === "string") {
    return content;
  }
  return content.map((part) => part.text ?? "").join("\n");
}

function truncate(text: string): string {
  return text.length > MAX_TOOL_RESULT_CHARACTERS ? `${text.slice(0, MAX_TOOL_RESULT_CHARACTERS)}…` : text;
}
