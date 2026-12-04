import { applyFormat, type MarkdownFormat } from "../../common/markdown/markdownFormat.js";
import { h, useEffect, useRef, useState, type Signal } from "../vendor/preact.js";
import { IconButton } from "../ui/iconButton.js";
import { MARKDOWN_TOOLBAR_BUTTONS } from "./markdownToolbar.js";
import { MarkdownView } from "./markdownView.js";

const EMPTY_PREVIEW_TEXT = "Nothing to preview";

interface MarkdownEditorProps {
  text: Signal<string>;
  commentedCode: string[];
  commentedLanguage: string | undefined;
}

export function MarkdownEditor({ text, commentedCode, commentedLanguage }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);

  useEffect(() => {
    if (!isPreviewing) {
      textareaRef.current!.focus();
    }
  }, [text, isPreviewing]);

  const formatSelection = (format: MarkdownFormat) => {
    const textarea = textareaRef.current!;
    const { value, selectionStart, selectionEnd } = textarea;
    const formatted = applyFormat({ text: value, selectionStart, selectionEnd }, format, commentedCode);
    text.value = formatted.text;
    textarea.value = formatted.text;
    textarea.setSelectionRange(formatted.selectionStart, formatted.selectionEnd);
    textarea.focus();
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
          {MARKDOWN_TOOLBAR_BUTTONS.map(({ format, label, iconName }) => (
            <IconButton name={iconName} label={label} onClick={() => formatSelection(format)} />
          ))}
        </div>
      </div>
      <div class="markdown-editor-body">
        <textarea
          ref={textareaRef}
          value={text.value}
          hidden={isPreviewing}
          onInput={(event) => (text.value = event.currentTarget.value)}
        />
        <MarkdownView
          class="markdown-preview"
          markdown={isPreviewing ? previewText : ""}
          commentedCode={commentedCode}
          commentedLanguage={commentedLanguage}
          hidden={!isPreviewing}
        />
      </div>
    </div>
  );
}
