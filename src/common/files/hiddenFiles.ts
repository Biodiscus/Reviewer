export const DEFAULT_HIDDEN_FILE_PATTERNS = [
  "*.test.*",
  "*.spec.*",
  "*_test.*",
  "test_*",
  "**/test/**",
  "**/tests/**",
  "**/__tests__/**",
];

const PATH_SEPARATOR = "/";
const GLOB_TOKEN = /\*\*\/|\*\*|\*|\?|[.+^${}()|[\]\\]/g;
const REGEX_BY_GLOB_TOKEN: Record<string, string> = {
  "**/": "(?:.*/)?",
  "**": ".*",
  "*": "[^/]*",
  "?": "[^/]",
};

// A pattern without a slash is matched against the file name, one with a slash against the whole path
export function createHiddenFileMatcher(patterns: string[]): (path: string) => boolean {
  const matchers = patterns.map(createPatternMatcher);
  return (path) => matchers.some((matches) => matches(path));
}

function createPatternMatcher(pattern: string): (path: string) => boolean {
  const regularExpression = globToRegularExpression(pattern);
  if (pattern.includes(PATH_SEPARATOR)) {
    return (path) => regularExpression.test(path);
  }
  return (path) => regularExpression.test(path.split(PATH_SEPARATOR).at(-1)!);
}

function globToRegularExpression(glob: string): RegExp {
  const source = glob.replace(GLOB_TOKEN, (token) => REGEX_BY_GLOB_TOKEN[token] ?? `\\${token}`);
  return new RegExp(`^${source}$`);
}
