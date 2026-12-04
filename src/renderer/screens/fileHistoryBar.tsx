import { h } from "../vendor/preact.js";
import type { FileHistory } from "./fileHistory.js";

const WORKING_TREE_ID = "";

export function FileHistoryBar({ history }: { history: FileHistory }) {
  const selectedCommit = history.selectedCommit.value;
  return (
    <div class="file-history-bar">
      <select
        aria-label="Show the file as of a commit"
        value={selectedCommit?.id ?? WORKING_TREE_ID}
        onChange={(event) => history.selectCommit(event.currentTarget.value || undefined)}
      >
        <option value={WORKING_TREE_ID}>Current</option>
        {history.commits.value.map((commit) => (
          <option value={commit.id}>{`${commit.shortId} ${commit.message}`}</option>
        ))}
      </select>
      {selectedCommit && (
        <label class="toggle-label">
          <input
            type="checkbox"
            checked={history.isShowingChanges.value}
            onChange={() => history.toggleShowingChanges()}
          />
          Show changes
        </label>
      )}
    </div>
  );
}
