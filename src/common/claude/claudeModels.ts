import type { ClaudeEffort } from "../reviewerApi";

export const DEFAULT_CLAUDE_MODEL = "default";

export interface ClaudeModelOption {
  id: string;
  label: string;
  description: string;
}

export const CLAUDE_MODEL_OPTIONS: ClaudeModelOption[] = [
  {
    id: DEFAULT_CLAUDE_MODEL,
    label: "Default (recommended)",
    description: "Opus 5.5 · Best for everyday, complex tasks",
  },
  { id: "claude-opus-5-5", label: "Opus 5.5", description: "For complex work and everyday tasks" },
  { id: "claude-sonnet-5-5", label: "Sonnet 5.5", description: "Most efficient for simpler tasks" },
  { id: "claude-haiku-5-5", label: "Haiku 5.5", description: "Fastest for quick answers" },
  {
    id: "claude-fable-5-1",
    label: "Fable 5.1",
    description: "Most capable for your hardest and longest-running tasks",
  },
];

export const CLAUDE_EFFORTS: ClaudeEffort[] = ["low", "medium", "high", "xhigh", "max"];

export function buildClaudeModelArguments(model: string, effort: ClaudeEffort): string[] {
  const modelArguments = model === DEFAULT_CLAUDE_MODEL ? [] : ["--model", model];
  return [...modelArguments, "--effort", effort];
}
