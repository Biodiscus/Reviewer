import type { ReviewReply } from "../reviewerApi";

const UNEXPECTED_FORMAT = "Claude did not answer in the expected format";

export function parseReviewReplies(output: string): ReviewReply[] {
  const replies = JSON.parse(output).structured_output?.replies;
  if (!Array.isArray(replies) || !replies.every(isReviewReply)) {
    throw new Error(UNEXPECTED_FORMAT);
  }
  return replies;
}

function isReviewReply(value: unknown): value is ReviewReply {
  const reply = value as ReviewReply;
  return Number.isInteger(reply?.threadNumber) && typeof reply.text === "string";
}
