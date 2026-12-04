import { describeClaudeSteps } from "../../common/claude/claudeSteps";
import type { ClaudeStep } from "../../common/reviewerApi";

const RESULT_MESSAGE_TYPE = "result";

export class ClaudeStreamOutput {
  private latestResultLine: string | undefined;

  constructor(private readonly onStep: (step: ClaudeStep) => void) {}

  get resultLine(): string {
    if (this.latestResultLine === undefined) {
      throw new Error("Claude stopped without sending a result");
    }
    return this.latestResultLine;
  }

  addLine(line: string): void {
    if (JSON.parse(line).type === RESULT_MESSAGE_TYPE) {
      this.latestResultLine = line;
      return;
    }
    describeClaudeSteps(line).forEach(this.onStep);
  }
}
