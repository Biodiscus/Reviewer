import type { IpcChannel } from "../reviewerApi";
import type { ReviewPaneCommand, ReviewPaneSnapshot } from "./reviewPaneMessages";

export interface WebviewRequest {
  requestId: number;
  channel: IpcChannel;
  args: unknown[];
}

export type WebviewReply =
  | { requestId: number; result: unknown }
  | { requestId: number; errorMessage: string };

export interface WebviewEvent {
  event: IpcChannel;
  payload?: unknown;
}

export interface EditorHost {
  onFileOpened(callback: (path: string) => void): void;
  openFileInEditor(path: string): Promise<void>;
  openFileView(path: string): Promise<void>;
  showError(message: string): Promise<void>;
  takePendingFile(): Promise<string | undefined>;
  onReviewPaneCommand(callback: (command: ReviewPaneCommand) => void): void;
  publishReviewPane(snapshot: ReviewPaneSnapshot): Promise<void>;
}

export type MessageToWebview = WebviewReply | WebviewEvent;

export function isWebviewReply(message: MessageToWebview): message is WebviewReply {
  return "requestId" in message;
}

