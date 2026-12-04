import { signal } from "../vendor/preact.js";
import { ReviewComments } from "../../common/review/reviewComments.js";

// ReviewComments changes in place, so every change bumps a version signal that the views read.
export class ObservableReview {
  private readonly reviewComments = new ReviewComments();
  private readonly version = signal(0);

  get comments(): ReviewComments {
    this.version.value;
    return this.reviewComments;
  }

  change<Result>(update: (comments: ReviewComments) => Result): Result {
    const result = update(this.reviewComments);
    this.version.value += 1;
    return result;
  }
}
