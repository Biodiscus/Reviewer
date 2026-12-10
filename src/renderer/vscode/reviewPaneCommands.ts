import type { ReviewPaneCommand } from "../../common/ipc/reviewPaneMessages.js";
import type { ReviewPaneActions } from "../screens/reviewPane.js";

export function createCommandSender(sendCommand: (command: ReviewPaneCommand) => void): ReviewPaneActions {
  return {
    discardReview: () => sendCommand({ kind: "discard" }),
    sendReview: (generalComment) => sendCommand({ kind: "send", generalComment }),
    showComment: (target) => sendCommand({ kind: "show", target }),
    editComment: (target) => sendCommand({ kind: "edit", target }),
    removeThread: (target) => sendCommand({ kind: "remove", target }),
    suggestionActions: {
      apply: (target, changes) => sendCommand({ kind: "apply", target, changes }),
      reject: (target) => sendCommand({ kind: "reject", target }),
    },
  };
}

export function runReviewPaneCommand(actions: ReviewPaneActions, command: ReviewPaneCommand): void {
  switch (command.kind) {
    case "discard":
      return actions.discardReview();
    case "send":
      return actions.sendReview(command.generalComment);
    case "show":
      return actions.showComment(command.target);
    case "edit":
      return actions.editComment(command.target);
    case "remove":
      return actions.removeThread(command.target);
    case "apply":
      return actions.suggestionActions.apply(command.target, command.changes);
    case "reject":
      return actions.suggestionActions.reject(command.target);
  }
}
