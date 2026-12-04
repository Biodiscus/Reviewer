export interface ReviewComment {
  path: string;
  text: string;
}

export class ReviewComments {
  private readonly commentsByPath = new Map<string, string>();

  get count(): number {
    return this.commentsByPath.size;
  }

  get all(): ReviewComment[] {
    return [...this.commentsByPath].map(([path, text]) => ({ path, text }));
  }

  getComment(path: string): string {
    return this.commentsByPath.get(path) ?? "";
  }

  setComment(path: string, text: string): void {
    const trimmedText = text.trim();
    if (trimmedText === "") {
      this.removeComment(path);
      return;
    }
    this.commentsByPath.set(path, trimmedText);
  }

  removeComment(path: string): void {
    this.commentsByPath.delete(path);
  }
}
