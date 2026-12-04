import { randomUUID } from "node:crypto";
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getPastedImageExtension } from "../../common/review/pastedImage";
import type { Attachment } from "../../common/reviewerApi";

// Claude may only read the project and this folder, so every attachment is stored here.
export class AttachmentStore {
  constructor(readonly directory: string) {}

  async savePastedImage(bytes: unknown, mimeType: unknown): Promise<string> {
    const extension = getPastedImageExtension(mimeType, bytes);
    await mkdir(this.directory, { recursive: true });
    const filePath = path.join(this.directory, `${randomUUID()}.${extension}`);
    await writeFile(filePath, bytes as Uint8Array);
    return filePath;
  }

  async copyFile(sourcePath: string): Promise<Attachment> {
    const name = path.basename(sourcePath);
    const attachmentDirectory = path.join(this.directory, randomUUID());
    await mkdir(attachmentDirectory, { recursive: true });
    const copiedPath = path.join(attachmentDirectory, name);
    await copyFile(sourcePath, copiedPath);
    return { name, path: copiedPath };
  }
}
