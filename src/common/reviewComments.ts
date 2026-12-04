export class ReviewComments {
  private readonly commentsByPath = new Map<string, string>();

  get count(): number {
    return this.commentsByPath.size;
  }

  getComment(path: string): string {
    return this.commentsByPath.get(path) ?? "";
  }

  setComment(path: string, text: string): void {
    const trimmedText = text.trim();
    if (trimmedText === "") {
      this.commentsByPath.delete(path);
      return;
    }
    this.commentsByPath.set(path, trimmedText);
  }
}
