import { execFile, spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { promisify } from "node:util";
import { buildClaudeModelArguments } from "../../common/claude/claudeModels";
import { parseClaudeAuthStatus } from "../../common/claude/claudeAccount";
import { parseReviewReplies } from "../../common/claude/claudeReviewReplies";
import { parseClaudeUsage } from "../../common/claude/claudeUsage";
import { ClaudeStreamOutput } from "./claudeStreamOutput";
import type { ClaudeAccount, ClaudeEffort, ClaudeStep, ClaudeUsageLimit, ReviewReply } from "../../common/reviewerApi";

const execFileAsync = promisify(execFile);

interface RunOptions {
  cwd?: string;
  timeout?: number;
}

const LOGIN_TIMEOUT_MILLISECONDS = 5 * 60 * 1000;
const REVIEW_TIMEOUT_MILLISECONDS = 10 * 60 * 1000;

const REVIEW_REPLIES_SCHEMA = JSON.stringify({
  type: "object",
  properties: {
    replies: {
      type: "array",
      items: {
        type: "object",
        properties: { threadNumber: { type: "integer" }, text: { type: "string" } },
        required: ["threadNumber", "text"],
      },
    },
  },
  required: ["replies"],
});

export class ClaudeCli {
  constructor(
    private readonly executablePath: string,
    private readonly attachmentsDirectory: string,
  ) {}

  async getAccount(): Promise<ClaudeAccount> {
    const output = await this.readAuthStatus();
    return parseClaudeAuthStatus(output);
  }

  async login(): Promise<ClaudeAccount> {
    await this.run(["auth", "login", "--claudeai"], LOGIN_TIMEOUT_MILLISECONDS);
    return this.getAccount();
  }

  async logout(): Promise<ClaudeAccount> {
    await this.run(["auth", "logout"]);
    return this.getAccount();
  }

  async getUsageLimits(): Promise<ClaudeUsageLimit[]> {
    // "--no-session-persistence" keeps this lookup out of the user's Claude session history
    const output = await this.runWithInput(["-p", "/usage", "--no-session-persistence"], "");
    return parseClaudeUsage(output);
  }

  async replyToReview(
    projectDirectory: string,
    reviewPrompt: string,
    model: string,
    effort: ClaudeEffort,
    onStep: (step: ClaudeStep) => void,
  ): Promise<ReviewReply[]> {
    // "--continue" resumes the latest session in the project, which is the one that wrote the code under review
    const args = [
      ...["-p", "--continue", "--permission-mode", "plan", "--add-dir", this.attachmentsDirectory],
      ...["--output-format", "stream-json", "--verbose", "--json-schema", REVIEW_REPLIES_SCHEMA],
      ...buildClaudeModelArguments(model, effort),
    ];
    const options = { cwd: projectDirectory, timeout: REVIEW_TIMEOUT_MILLISECONDS };
    const output = new ClaudeStreamOutput(onStep);
    await this.streamLines(args, reviewPrompt, options, (line) => output.addLine(line));
    return parseReviewReplies(output.resultLine);
  }

  private async readAuthStatus(): Promise<string> {
    try {
      return await this.run(["auth", "status"]);
    } catch (error) {
      // "claude auth status" exits with 1 when logged out, and still prints the status as JSON
      const output = (error as { stdout?: string }).stdout;
      if (output) {
        return output;
      }
      throw error;
    }
  }

  private async runWithInput(args: string[], input: string, options: RunOptions = {}): Promise<string> {
    // In print mode the CLI waits for input on stdin before it starts
    const pending = execFileAsync(this.executablePath, args, options);
    pending.child.stdin?.end(input);
    const { stdout } = await pending;
    return stdout;
  }

  private streamLines(args: string[], input: string, options: RunOptions, onLine: (line: string) => void): Promise<void> {
    return new Promise((resolve, reject) => {
      const child = spawn(this.executablePath, args, options);
      let errorOutput = "";
      child.stderr.on("data", (chunk) => (errorOutput += chunk));
      createInterface({ input: child.stdout }).on("line", onLine);
      child.on("error", reject);
      child.on("close", (exitCode, signal) => {
        if (exitCode === 0) {
          resolve();
          return;
        }
        reject(new Error(`Claude stopped (${signal ?? `exit code ${exitCode}`}): ${errorOutput}`.trim()));
      });
      child.stdin.end(input);
    });
  }

  private async run(args: string[], timeout?: number): Promise<string> {
    const { stdout } = await execFileAsync(this.executablePath, args, { timeout });
    return stdout;
  }
}
