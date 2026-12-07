import type { WebviewReply, WebviewRequest } from "../../common/ipc/webviewMessages";
import type { IpcChannel } from "../../common/reviewerApi";

export type ChannelHandler = (...args: unknown[]) => Promise<unknown>;

export class RequestRouter {
  constructor(private readonly handlers: Partial<Record<IpcChannel, ChannelHandler>>) {}

  async handle(request: WebviewRequest): Promise<WebviewReply> {
    const handler = this.handlers[request.channel];
    if (!handler) {
      return { requestId: request.requestId, errorMessage: `"${request.channel}" is not supported in VS Code` };
    }
    try {
      return { requestId: request.requestId, result: await handler(...request.args) };
    } catch (error) {
      return { requestId: request.requestId, errorMessage: (error as Error).message };
    }
  }
}
