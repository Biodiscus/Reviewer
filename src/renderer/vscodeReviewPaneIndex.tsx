import type { ReviewPaneCommand, ReviewPaneSnapshot } from "../common/ipc/reviewPaneMessages.js";
import { mountView } from "./ui/mountView.js";
import { h, signal } from "./vendor/preact.js";
import { createCommandSender } from "./vscode/reviewPaneCommands.js";
import { StandaloneReviewPane } from "./vscode/standaloneReviewPane.js";
import { createWebviewChannel } from "./vscode/webviewChannel.js";

const channel = createWebviewChannel(acquireVsCodeApi(), window);
const snapshot = signal<ReviewPaneSnapshot | undefined>(undefined);

function sendCommand(command: ReviewPaneCommand): void {
  channel.invoke("review-pane:run-command", command).catch((error) => console.error("Sending the command failed", error));
}

channel.listen("review-pane:state-changed", (latestSnapshot) => {
  snapshot.value = latestSnapshot as ReviewPaneSnapshot | undefined;
});
snapshot.value = await channel.invoke<ReviewPaneSnapshot | undefined>("review-pane:get-state");
document.querySelector("#screen")!.append(mountView(<StandaloneReviewPane snapshot={snapshot} actions={createCommandSender(sendCommand)} />));
