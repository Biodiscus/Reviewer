import type { ReviewPaneCommand, ReviewPaneSnapshot } from "../../common/ipc/reviewPaneMessages";

type ShowSnapshot = (snapshot: ReviewPaneSnapshot | undefined) => void;
type RunCommand = (command: ReviewPaneCommand) => void;

// Connects the review pane view to the Reviewer panel that owns the review. Either side may not be open yet.
export class ReviewPaneRelay {
  private latestSnapshot: ReviewPaneSnapshot | undefined;
  private showSnapshot: ShowSnapshot | undefined;
  private runCommandInPanel: RunCommand | undefined;

  getSnapshot(): ReviewPaneSnapshot | undefined {
    return this.latestSnapshot;
  }

  publish(snapshot: ReviewPaneSnapshot | undefined): void {
    this.latestSnapshot = snapshot;
    this.showSnapshot?.(snapshot);
  }

  runCommand(command: ReviewPaneCommand): void {
    this.runCommandInPanel?.(command);
  }

  connectPane(showSnapshot: ShowSnapshot): void {
    this.showSnapshot = showSnapshot;
  }

  disconnectPane(): void {
    this.showSnapshot = undefined;
  }

  connectPanel(runCommand: RunCommand): void {
    this.runCommandInPanel = runCommand;
  }

  // A newer panel may have connected since, and it keeps the connection
  disconnectPanel(runCommand: RunCommand): void {
    if (this.runCommandInPanel === runCommand) {
      this.runCommandInPanel = undefined;
      this.publish(undefined);
    }
  }
}
