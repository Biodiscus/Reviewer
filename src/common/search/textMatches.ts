// shortcut: lower-casing can change a text's length for a few rare letters, upgrade when a match lands off by a character
export function findMatchOffsets(text: string, query: string): number[] {
  if (query === "") {
    return [];
  }
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const offsets: number[] = [];
  let offset = lowerText.indexOf(lowerQuery);
  while (offset !== -1) {
    offsets.push(offset);
    offset = lowerText.indexOf(lowerQuery, offset + lowerQuery.length);
  }
  return offsets;
}
