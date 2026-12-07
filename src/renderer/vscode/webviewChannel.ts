import {
  isWebviewReply,
  type MessageToWebview,
  type WebviewReply,
  type WebviewRequest,
} from "../../common/ipc/webviewMessages.js";
import type { IpcChannel } from "../../common/reviewerApi";

export interface VsCodeApi {
  postMessage(message: unknown): void;
}

interface PendingRequest {
  resolve(result: unknown): void;
  reject(error: Error): void;
}

export interface WebviewChannel {
  invoke<Result>(channel: IpcChannel, ...args: unknown[]): Promise<Result>;
  listen(channel: IpcChannel, callback: (payload: unknown) => void): void;
}

export function createWebviewChannel(vscodeApi: VsCodeApi, messageSource: EventTarget): WebviewChannel {
  const pendingRequests = new Map<number, PendingRequest>();
  const eventListeners = new Map<IpcChannel, (payload: unknown) => void>();
  let nextRequestId = 1;

  function settleRequest(reply: WebviewReply): void {
    const pendingRequest = pendingRequests.get(reply.requestId)!;
    pendingRequests.delete(reply.requestId);
    if ("errorMessage" in reply) {
      pendingRequest.reject(new Error(reply.errorMessage));
    } else {
      pendingRequest.resolve(reply.result);
    }
  }

  messageSource.addEventListener("message", (event) => {
    const message = (event as MessageEvent<MessageToWebview>).data;
    if (isWebviewReply(message)) {
      settleRequest(message);
    } else {
      eventListeners.get(message.event)?.(message.payload);
    }
  });

  function invoke<Result>(channel: IpcChannel, ...args: unknown[]): Promise<Result> {
    return new Promise((resolve, reject) => {
      const requestId = nextRequestId++;
      pendingRequests.set(requestId, { resolve: resolve as PendingRequest["resolve"], reject });
      vscodeApi.postMessage({ requestId, channel, args } satisfies WebviewRequest);
    });
  }

  function listen(channel: IpcChannel, callback: (payload: unknown) => void): void {
    // Screens register again each time they are shown, and only the latest one may react
    eventListeners.set(channel, callback);
  }

  return { invoke, listen };
}
