export interface FileEdit {
  path: string;
  oldText: string;
  newText: string;
}

const EDIT_BLOCK = /^```edit +(\S[^\n]*)\n<<<<<<< old\n([\s\S]*?)^=======\n([\s\S]*?)^>>>>>>> new\n```[ \t]*$/gm;

function withoutFinalNewline(text: string): string {
  return text.replace(/\n$/, "");
}

export function findFileEdits(messageText: string): FileEdit[] {
  return [...messageText.matchAll(EDIT_BLOCK)].map(([, path, oldText, newText]) => ({
    path: path.trim(),
    oldText: withoutFinalNewline(oldText),
    newText: withoutFinalNewline(newText),
  }));
}

export function validateFileEdits(candidate: unknown): FileEdit[] {
  const isEdit = (edit: Partial<FileEdit>) =>
    typeof edit?.path === "string" && edit.path !== "" && typeof edit.oldText === "string" && typeof edit.newText === "string";
  if (!Array.isArray(candidate) || candidate.length === 0 || !candidate.every(isEdit)) {
    throw new Error("Rejected file edits that are not valid");
  }
  return candidate.map(({ path, oldText, newText }) => ({ path, oldText, newText }));
}

// An empty old text appends the new text to the end of the file. A missing file counts as empty.
export function applyFileEditToText(fileText: string, { path, oldText, newText }: FileEdit): string {
  if (oldText === "") {
    const separator = fileText === "" || fileText.endsWith("\n") ? "" : "\n";
    return `${fileText}${separator}${newText}\n`;
  }
  const start = fileText.indexOf(oldText);
  const isFoundOnce = start >= 0 && fileText.indexOf(oldText, start + 1) < 0;
  // A suggestion applied first can already have made this same change
  if (start < 0 && newText !== "" && fileText.split(newText).length === 2) {
    return fileText;
  }
  if (!isFoundOnce) {
    throw new Error(`The text to replace is not in ${path} exactly once, so nothing was applied`);
  }
  return fileText.slice(0, start) + newText + fileText.slice(start + oldText.length);
}
