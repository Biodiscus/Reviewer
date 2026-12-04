export interface CommentedLine {
  kind: "added" | "removed";
  startNumber: number;
  endNumber: number;
}

export interface CommentTarget {
  path: string;
  line?: CommentedLine;
}

export interface ReviewMessage {
  text: string;
  createdAt: Date;
}

export interface ReviewThread {
  target: CommentTarget;
  messages: ReviewMessage[];
  isOutdated: boolean;
}

export function commentKey(target: CommentTarget): string {
  if (!target.line) {
    return target.path;
  }
  const { kind, startNumber, endNumber } = target.line;
  return `${target.path}:${kind}:${startNumber}-${endNumber}`;
}

export function describeTarget(target: CommentTarget): string {
  if (!target.line) {
    return target.path;
  }
  const { kind, startNumber, endNumber } = target.line;
  const lineRange = startNumber === endNumber ? `${startNumber}` : `${startNumber}-${endNumber}`;
  const removedSuffix = kind === "removed" ? " (removed)" : "";
  return `${target.path}:${lineRange}${removedSuffix}`;
}

export class ReviewComments {
  private readonly threadsByKey = new Map<string, ReviewThread>();

  get count(): number {
    return this.all.reduce((total, thread) => total + thread.messages.length, 0);
  }

  get all(): ReviewThread[] {
    return [...this.threadsByKey.values()];
  }

  getMessages(target: CommentTarget): ReviewMessage[] {
    return this.threadsByKey.get(commentKey(target))?.messages ?? [];
  }

  addMessage(target: CommentTarget, text: string, createdAt: Date): void {
    const trimmedText = text.trim();
    if (trimmedText === "") {
      return;
    }
    this.setMessages(target, [...this.getMessages(target), { text: trimmedText, createdAt }]);
  }

  editMessage(target: CommentTarget, messageIndex: number, text: string): void {
    const trimmedText = text.trim();
    if (trimmedText === "") {
      return;
    }
    const messages = this.getMessages(target).map((message, index) =>
      index === messageIndex ? { ...message, text: trimmedText } : message,
    );
    this.setMessages(target, messages);
  }

  removeMessage(target: CommentTarget, messageIndex: number): void {
    const remainingMessages = this.getMessages(target).filter((_, index) => index !== messageIndex);
    if (remainingMessages.length === 0) {
      this.removeThread(target);
      return;
    }
    this.setMessages(target, remainingMessages);
  }

  removeThread(target: CommentTarget): void {
    this.threadsByKey.delete(commentKey(target));
  }

  isOutdated(target: CommentTarget): boolean {
    return this.threadsByKey.get(commentKey(target))?.isOutdated ?? false;
  }

  markFileOutdated(path: string): void {
    for (const thread of this.threadsByKey.values()) {
      if (thread.target.path === path) {
        thread.isOutdated = true;
      }
    }
  }

  private setMessages(target: CommentTarget, messages: ReviewMessage[]): void {
    this.threadsByKey.set(commentKey(target), { target, messages, isOutdated: this.isOutdated(target) });
  }
}
