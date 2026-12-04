import {
  addSuggestion,
  pasteAsContext,
  pasteImageLink,
  type TextSelection,
} from "../../common/markdown/markdownFormat.js";
import type { Attachment } from "../../common/reviewerApi.js";
import { h, useEffect, useRef, useState, type Signal } from "../vendor/preact.js";
import { AttachmentList } from "../review/attachmentList.js";
import { IconButton } from "../ui/iconButton.js";
import { MarkdownView } from "./markdownView.js";

const EMPTY_PREVIEW_TEXT = "Nothing to preview";

interface MarkdownEditorProps {
  text: Signal<string>;
  attachments: Signal<Attachment[]>;
  commentedCode: string[];
  commentedLanguage: string | undefined;
  savePastedImage: (image: File) => Promise<string>;
  chooseAttachments: () => Promise<Attachment[]>;
}

export function MarkdownEditor({
  text,
  attachments,
  commentedCode,
  commentedLanguage,
  savePastedImage,
  chooseAttachments,
}: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);

  useEffect(() => {
    if (!isPreviewing) {
      textareaRef.current!.focus();
    }
  }, [text, isPreviewing]);

  const showSelection = (textarea: HTMLTextAreaElement, result: TextSelection) => {
    text.value = result.text;
    textarea.value = result.text;
    textarea.setSelectionRange(result.selectionStart, result.selectionEnd);
    textarea.focus();
  };

  const addSuggestionBlock = () => {
    const textarea = textareaRef.current!;
    showSelection(textarea, addSuggestion(readSelection(textarea), commentedCode));
  };

  const attachFiles = async () => {
    const chosenAttachments = await chooseAttachments();
    attachments.value = [...attachments.value, ...chosenAttachments];
  };

  const readSelection = (textarea: HTMLTextAreaElement): TextSelection => {
    const { value, selectionStart, selectionEnd } = textarea;
    return { text: value, selectionStart, selectionEnd };
  };

  const pasteImage = async (textarea: HTMLTextAreaElement, image: File) => {
    try {
      const imagePath = await savePastedImage(image);
      showSelection(textarea, pasteImageLink(readSelection(textarea), imagePath));
    } catch (error) {
      window.alert((error as Error).message);
    }
  };

  const findPastedImage = (clipboardData: DataTransfer): File | null => {
    const imageItem = [...clipboardData.items].find((item) => item.kind === "file" && item.type.startsWith("image/"));
    return imageItem?.getAsFile() ?? null;
  };

  const pasteClipboard = (event: ClipboardEvent) => {
    const textarea = event.currentTarget as HTMLTextAreaElement;
    const clipboardData = event.clipboardData!;
    const pastedImage = findPastedImage(clipboardData);
    const pastedText = clipboardData.getData("text/plain");
    if (pastedImage) {
      event.preventDefault();
      void pasteImage(textarea, pastedImage);
    } else if (pastedText !== "") {
      event.preventDefault();
      showSelection(textarea, pasteAsContext(readSelection(textarea), pastedText));
    }
  };

  const removeAttachment = (removed: Attachment) => {
    attachments.value = attachments.value.filter((attachment) => attachment !== removed);
  };

  const previewText = text.value.trim() === "" ? EMPTY_PREVIEW_TEXT : text.value;
  return (
    <div class="markdown-editor">
      <div class="markdown-editor-header">
        <button role="tab" aria-selected={isPreviewing ? "false" : "true"} onClick={() => setIsPreviewing(false)}>
          Write
        </button>
        <button role="tab" aria-selected={isPreviewing ? "true" : "false"} onClick={() => setIsPreviewing(true)}>
          Review
        </button>
        <div class="markdown-toolbar" hidden={isPreviewing}>
          <IconButton name="diff" label="Add a suggestion" onClick={addSuggestionBlock} />
          <IconButton name="paperclip" label="Attach files" onClick={attachFiles} />
        </div>
      </div>
      <div class="markdown-editor-body">
        <textarea
          ref={textareaRef}
          value={text.value}
          hidden={isPreviewing}
          onInput={(event) => (text.value = event.currentTarget.value)}
          onPaste={pasteClipboard}
        />
        <MarkdownView
          class="markdown-preview"
          markdown={isPreviewing ? previewText : ""}
          commentedCode={commentedCode}
          commentedLanguage={commentedLanguage}
          hidden={!isPreviewing}
        />
      </div>
      <AttachmentList attachments={attachments.value} onRemove={removeAttachment} />
    </div>
  );
}
