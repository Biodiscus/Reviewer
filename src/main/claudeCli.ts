import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { parseClaudeAuthStatus } from "../common/claudeAccount";
import { parseClaudeUsage } from "../common/claudeUsage";
import type { ClaudeAccount, ClaudeUsageLimit } from "../common/reviewerApi";

const execFileAsync = promisify(execFile);

const LOGIN_TIMEOUT_MILLISECONDS = 5 * 60 * 1000;

export class ClaudeCli {
  constructor(private readonly executablePath: string) {}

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
    const output = await this.runWithoutInput(["-p", "/usage", "--no-session-persistence"]);
    return parseClaudeUsage(output);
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

  private async runWithoutInput(args: string[]): Promise<string> {
    // In print mode the CLI waits for input on stdin before it starts
    const pending = execFileAsync(this.executablePath, args);
    pending.child.stdin?.end();
    const { stdout } = await pending;
    return stdout;
  }

  private async run(args: string[], timeout?: number): Promise<string> {
    const { stdout } = await execFileAsync(this.executablePath, args, { timeout });
    return stdout;
  }
}
