import type { Attachment, ReviewReply } from "../reviewerApi";

// A context line is an unchanged line. Like an added line, it is numbered by its place in the new file.
export interface CommentedLine {
  kind: "added" | "removed" | "context";
  startNumber: number;
  endNumber: number;
}

export interface CommentTarget {
  path: string;
  line?: CommentedLine;
}

export const GENERAL_COMMENT_TARGET: CommentTarget = { path: "" };

export function isGeneralComment(target: CommentTarget): boolean {
  return target.path === GENERAL_COMMENT_TARGET.path;
}

export type MessageAuthor = "user" | "claude";

export type SuggestionStatus = "accepted" | "rejected";

export type ThreadStatus = SuggestionStatus | "answered";

export interface ReviewMessage {
  author: MessageAuthor;
  text: string;
  attachments: Attachment[];
  createdAt: Date;
  isPending: boolean;
  suggestionStatus?: SuggestionStatus;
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
  if (isGeneralComment(target)) {
    return "General comment";
  }
  if (!target.line) {
    return target.path;
  }
  const { kind, startNumber, endNumber } = target.line;
  const lineRange = startNumber === endNumber ? `${startNumber}` : `${startNumber}-${endNumber}`;
  const removedSuffix = kind === "removed" ? " (removed)" : "";
  return `${target.path}:${lineRange}${removedSuffix}`;
}

const REVIEW_INTRODUCTION =
  "I reviewed your changes. Write a reply to every thread below and report it with the thread number. " +
  "A thread named General comment is about the whole change, not about one file. " +
  "put the complete replacement lines in a ```suggestion code block in your reply. Keep the code complete, " +
  "but make everything else brief and terse: no filler, no preamble. " +
  "A comment can have attached files or images, given by file path: read them to see them. " +
  "You cannot edit files. To change any file in the project, even one outside the diff, " +
  "put each change in an edit block, with the path relative to the project folder. " +
  "The old text must match the file exactly and occur once. An empty old text appends the new text to the file, or creates the file if it does not exist. " +
  "To delete a file, put its path in an empty delete block. Only files inside the project folder can be changed or deleted. " +
  "The reviewer applies all changes of your reply with one button, so keep them together in one reply:\n" +
  "```edit package.json\n<<<<<<< old\n  old text\n=======\n  new text\n>>>>>>> new\n```\n" +
  "```delete src/old.ts\n```";

const AUTHOR_LABELS: Record<MessageAuthor, string> = { user: "Reviewer", claude: "Claude" };

function describeAttachments({ attachments }: ReviewMessage): string {
  return attachments.map(({ name, path }) => `\nAttached file ${name}: ${path}`).join("");
}

export function buildReviewPrompt(threads: ReviewThread[]): string {
  const sections = threads.map((thread, index) => {
    const outdatedNote = thread.isOutdated ? "\n(The code changed after this comment was written.)" : "";
    const messageTexts = thread.messages
      .map((message) => `${AUTHOR_LABELS[message.author]}: ${message.text}${describeAttachments(message)}`)
      .join("\n\n");
    return `## Thread ${index + 1}: ${describeTarget(thread.target)}${outdatedNote}\n\n${messageTexts}`;
  });
  return [REVIEW_INTRODUCTION, ...sections].join("\n\n");
}

function findLastClaudeMessage(messages: ReviewMessage[]): ReviewMessage | undefined {
  const authors = messages.map((message) => message.author);
  return messages[authors.lastIndexOf("claude")];
}

export function isAnsweredByClaude(messages: ReviewMessage[]): boolean {
  const hasPendingMessage = messages.some((message) => message.isPending);
  return !hasPendingMessage && messages.at(-1)?.author === "claude";
}

export function getThreadStatus(messages: ReviewMessage[]): ThreadStatus | undefined {
  const suggestionStatus = findLastClaudeMessage(messages)?.suggestionStatus;
  const hasPendingMessage = messages.some((message) => message.isPending);
  const isReopened = suggestionStatus === "accepted" && hasPendingMessage;
  if (suggestionStatus && !isReopened) {
    return suggestionStatus;
  }
  return isAnsweredByClaude(messages) ? "answered" : undefined;
}

function findThreadByNumber(threads: ReviewThread[], threadNumber: number): ReviewThread {
  const thread = threads[threadNumber - 1];
  if (!thread) {
    throw new Error(`Claude replied to thread ${threadNumber}, which was not part of the review`);
  }
  return thread;
}

export class ReviewComments {
  private readonly threadsByKey = new Map<string, ReviewThread>();

  get count(): number {
    return this.threadsByKey.size;
  }

  get all(): ReviewThread[] {
    return [...this.threadsByKey.values()];
  }

  get pending(): ReviewThread[] {
    return this.all.filter((thread) => thread.messages.some((message) => message.isPending));
  }

  getMessages(target: CommentTarget): ReviewMessage[] {
    return this.threadsByKey.get(commentKey(target))?.messages ?? [];
  }

  addMessage(target: CommentTarget, text: string, createdAt: Date, attachments: Attachment[] = []): void {
    this.appendMessage(target, "user", text, createdAt, attachments);
  }

  // Returns the threads that got a reply. A thread removed while Claude was answering is skipped.
  addClaudeReplies(askedThreads: ReviewThread[], replies: ReviewReply[], createdAt: Date): CommentTarget[] {
    const threadReplies = replies.map((reply) => ({
      thread: findThreadByNumber(askedThreads, reply.threadNumber),
      text: reply.text,
    }));
    const openReplies = threadReplies.filter(({ thread }) => this.threadsByKey.has(commentKey(thread.target)));
    openReplies.forEach(({ thread, text }) => {
      this.appendMessage(thread.target, "claude", text, createdAt, []);
      this.markMessagesSent(thread.target, thread.messages);
    });
    return openReplies.map(({ thread }) => thread.target);
  }

  // Claude answered the first pending message before it was edited, so everything it said after that is stale.
  // Returns the threads that lost replies.
  discardRepliesToPendingMessages(): CommentTarget[] {
    const changedTargets: CommentTarget[] = [];
    for (const thread of this.all) {
      const firstPendingIndex = thread.messages.findIndex((message) => message.isPending);
      if (firstPendingIndex < 0) {
        continue;
      }
      const keptMessages = thread.messages.filter(
        (message, index) => index < firstPendingIndex || message.author === "user",
      );
      if (keptMessages.length < thread.messages.length) {
        this.setMessages(thread.target, keptMessages);
        changedTargets.push(thread.target);
      }
    }
    return changedTargets;
  }

  editMessage(target: CommentTarget, messageIndex: number, text: string, attachments: Attachment[]): void {
    const trimmedText = text.trim();
    if (trimmedText === "") {
      return;
    }
    const messages = this.getMessages(target).map((message, index) =>
      index === messageIndex ? { ...message, text: trimmedText, attachments, isPending: true } : message,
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
      const isAccepted = findLastClaudeMessage(thread.messages)?.suggestionStatus === "accepted";
      if (thread.target.path === path && !isAccepted) {
        thread.isOutdated = true;
      }
    }
  }

  // Applying the suggestion changes the file itself, so it must not make its own thread outdated
  acceptLatestSuggestion(target: CommentTarget): void {
    this.resolveLatestSuggestion(target, "accepted");
    this.threadsByKey.get(commentKey(target))!.isOutdated = false;
  }

  rejectLatestSuggestion(target: CommentTarget): void {
    this.resolveLatestSuggestion(target, "rejected");
  }

  private resolveLatestSuggestion(target: CommentTarget, suggestionStatus: SuggestionStatus): void {
    const messages = this.getMessages(target);
    const latestClaudeMessage = findLastClaudeMessage(messages);
    this.setMessages(
      target,
      messages.map((message) => (message === latestClaudeMessage ? { ...message, suggestionStatus } : message)),
    );
  }

  private appendMessage(
    target: CommentTarget,
    author: MessageAuthor,
    text: string,
    createdAt: Date,
    attachments: Attachment[],
  ): void {
    const trimmedText = text.trim();
    if (trimmedText === "") {
      return;
    }
    const isPending = author === "user";
    this.setMessages(target, [...this.getMessages(target), { author, text: trimmedText, attachments, createdAt, isPending }]);
  }

  private markMessagesSent(target: CommentTarget, sentMessages: ReviewMessage[]): void {
    const messages = this.getMessages(target).map((message) =>
      sentMessages.includes(message) ? { ...message, isPending: false } : message,
    );
    this.setMessages(target, messages);
  }

  private setMessages(target: CommentTarget, messages: ReviewMessage[]): void {
    this.threadsByKey.set(commentKey(target), { target, messages, isOutdated: this.isOutdated(target) });
  }
}
