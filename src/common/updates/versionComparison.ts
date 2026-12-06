// Releases are plain MAJOR.MINOR.PATCH tags, so pre-release suffixes are not handled.
export function isNewerVersion(candidate: string, current: string): boolean {
  const candidateParts = parseVersion(candidate);
  const currentParts = parseVersion(current);
  for (let index = 0; index < candidateParts.length; index++) {
    if (candidateParts[index] !== currentParts[index]) {
      return candidateParts[index] > currentParts[index];
    }
  }
  return false;
}

function parseVersion(version: string): number[] {
  return version.replace(/^v/, "").split(".").map(Number);
}
