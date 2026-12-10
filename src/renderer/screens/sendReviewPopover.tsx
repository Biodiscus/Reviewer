import { h, useEffect, useRef, useState } from "../vendor/preact.js";
import { IconButton } from "../ui/iconButton.js";

interface SendReviewPopoverProps {
  onSend(generalComment: string): void;
  onClose(): void;
}

export function SendReviewPopover({ onSend, onClose }: SendReviewPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [generalComment, setGeneralComment] = useState("");

  useEffect(() => {
    const closeOnOutsidePress = (event: PointerEvent) => {
      const isInsidePopover = popoverRef.current!.contains(event.target as Node);
      const isSendButton = (event.target as Element).closest('[aria-label="Send review to Claude"]');
      if (!isInsidePopover && !isSendButton) {
        onClose();
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  function send() {
    onSend(generalComment);
    onClose();
  }

  return (
    <div class="send-popover" role="dialog" aria-label="Send review to Claude" ref={popoverRef}>
      <p>
        Add a general comment about the whole change, or leave it empty to send only your comments.
      </p>
      <textarea
        aria-label="General comment"
        placeholder="General comment (optional)"
        value={generalComment}
        onInput={(event) => setGeneralComment(event.currentTarget.value)}
        autofocus
      />
      <div class="comment-form-actions">
        <IconButton name="x" label="Cancel" onClick={onClose} />
        <IconButton name="send" label="Send" class="primary" onClick={send} />
      </div>
    </div>
  );
}
