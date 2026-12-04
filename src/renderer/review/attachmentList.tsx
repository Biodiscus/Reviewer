import type { Attachment } from "../../common/reviewerApi.js";
import { h } from "../vendor/preact.js";
import { Icon, IconButton } from "../ui/iconButton.js";

interface AttachmentListProps {
  attachments: Attachment[];
  onRemove?: (attachment: Attachment) => void;
}

export function AttachmentList({ attachments, onRemove }: AttachmentListProps) {
  if (attachments.length === 0) {
    return null;
  }
  return (
    <ul class="attachment-list" aria-label="Attachments">
      {attachments.map((attachment) => (
        <li class="attachment" title={attachment.path}>
          <Icon name="file" />
          <span class="attachment-name">{attachment.name}</span>
          {onRemove && (
            <IconButton name="x" label={`Remove ${attachment.name}`} onClick={() => onRemove(attachment)} />
          )}
        </li>
      ))}
    </ul>
  );
}
