const GIT_FOLDER = ".git";
const GIT_ENTRIES_THAT_CHANGE_THE_DIFF = ["index", "HEAD", "refs"];
const IGNORED_FOLDER = "node_modules";
const PATH_SEPARATORS = /[\\/]/;

export function isRelevantChange(relativePath: string): boolean {
  const segments = relativePath.split(PATH_SEPARATORS);
  if (segments.includes(IGNORED_FOLDER)) {
    return false;
  }
  if (segments[0] !== GIT_FOLDER) {
    return true;
  }
  return GIT_ENTRIES_THAT_CHANGE_THE_DIFF.includes(segments[1]);
}
