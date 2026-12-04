export interface CommentedLine {
  kind: "added" | "removed";
  startNumber: number;
  endNumber: number;
}

export interface CommentTarget {
  path: string;
  line?: CommentedLine;
}

export interface ReviewComment {
  target: CommentTarget;
  text: string;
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
  private readonly commentsByKey = new Map<string, ReviewComment>();

  get count(): number {
    return this.commentsByKey.size;
  }

  get all(): ReviewComment[] {
    return [...this.commentsByKey.values()];
  }

  getComment(target: CommentTarget): string {
    return this.commentsByKey.get(commentKey(target))?.text ?? "";
  }

  setComment(target: CommentTarget, text: string): void {
    const trimmedText = text.trim();
    if (trimmedText === "") {
      this.removeComment(target);
      return;
    }
    this.commentsByKey.set(commentKey(target), { target, text: trimmedText });
  }

  removeComment(target: CommentTarget): void {
    this.commentsByKey.delete(commentKey(target));
  }
}
