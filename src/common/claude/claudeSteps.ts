const STRUCTURED_OUTPUT_TOOL = "StructuredOutput";
const TOOL_DETAIL_KEYS = ["description", "file_path", "pattern", "command", "path"];

interface MessageBlock {
  type: string;
  text?: string;
  name?: string;
  input?: Record<string, unknown>;
}

export function describeClaudeStep(streamLine: string): string | undefined {
  const message = JSON.parse(streamLine);
  if (message.type !== "assistant") {
    return undefined;
  }
  const blocks: MessageBlock[] = message.message.content;
  const descriptions = blocks.map(describeBlock).filter((description) => description !== undefined);
  return descriptions.at(-1);
}

function describeBlock(block: MessageBlock): string | undefined {
  if (block.type === "text") {
    return block.text?.trim() || undefined;
  }
  if (block.type === "tool_use" && block.name !== STRUCTURED_OUTPUT_TOOL) {
    return `${block.name} ${findToolDetail(block.input ?? {})}`.trim();
  }
  return undefined;
}

function findToolDetail(input: Record<string, unknown>): string {
  const detailKey = TOOL_DETAIL_KEYS.find((key) => typeof input[key] === "string");
  return detailKey ? (input[detailKey] as string) : "";
}
