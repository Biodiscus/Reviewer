const IMAGE_EXTENSIONS_BY_MIME_TYPE: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
};

export const MAX_PASTED_IMAGE_BYTES = 10 * 1024 * 1024;

export function getPastedImageExtension(mimeType: unknown, bytes: unknown): string {
  if (typeof mimeType !== "string" || !(mimeType in IMAGE_EXTENSIONS_BY_MIME_TYPE)) {
    throw new Error(`Rejected pasted image of type: ${mimeType}`);
  }
  if (!(bytes instanceof Uint8Array) || bytes.length === 0 || bytes.length > MAX_PASTED_IMAGE_BYTES) {
    throw new Error("Rejected pasted image that is empty or too large");
  }
  return IMAGE_EXTENSIONS_BY_MIME_TYPE[mimeType];
}
