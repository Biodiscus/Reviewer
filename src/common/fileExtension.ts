export function getFileExtension(path: string): string {
  const fileName = path.split("/").pop()!;
  const lastDotIndex = fileName.lastIndexOf(".");
  if (lastDotIndex <= 0) {
    return "";
  }
  return fileName.slice(lastDotIndex + 1).toLowerCase();
}
