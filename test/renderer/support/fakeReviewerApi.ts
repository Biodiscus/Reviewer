import type { Attachment, ReviewerApi, Settings } from "../../../src/common/reviewerApi";
import { DEFAULT_SETTINGS } from "../../../src/common/settings/settings";

export interface FakeReviewerApi extends ReviewerApi {
  savedImages: { bytes: Uint8Array; mimeType: string }[];
}

export function createFakeReviewerApi(overrides: Partial<ReviewerApi> = {}): FakeReviewerApi {
  const savedImages: FakeReviewerApi["savedImages"] = [];
  const unexpectedCall = (name: string) => () => Promise.reject(new Error(`Unexpected call to ${name}`));
  const settings: Settings = DEFAULT_SETTINGS;
  const api: FakeReviewerApi = {
    savedImages,
    listRecentEntries: async () => [],
    openFolder: async () => {},
    openFile: async () => {},
    listChangedFiles: async () => [],
    getChangedFileTree: async () => [],
    getFileDiff: async () => [],
    getFullFileDiff: async () => [],
    getFileCommits: async () => [],
    getCommitFileDiff: async () => [],
    getSettings: async () => settings,
    saveSettings: async () => {},
    showMenu: async () => {},
    setTitleBarColors: async () => {},
    watchProject: async () => {},
    getClaudeAccount: unexpectedCall("getClaudeAccount"),
    loginToClaude: unexpectedCall("loginToClaude"),
    logoutOfClaude: unexpectedCall("logoutOfClaude"),
    getClaudeUsageLimits: async () => [],
    getAppVersion: async () => "1.0.0",
    checkForUpdates: async () => ({ latestVersion: "1.0.0", isNewerVersionAvailable: false }),
    submitReview: async () => [],
    applySuggestion: async () => {},
    applyFileEdits: async () => {},
    deleteFiles: async () => {},
    savePastedImage: async (bytes, mimeType) => {
      savedImages.push({ bytes, mimeType });
      return `/attachments/pasted-${savedImages.length}.png`;
    },
    chooseAttachments: async (): Promise<Attachment[]> => [],
    confirm: async () => true,
    onShowSettings: () => {},
    onProjectChanged: () => {},
    onSettingsChanged: () => {},
    onClaudeStep: () => {},
    ...overrides,
  };
  return api;
}
