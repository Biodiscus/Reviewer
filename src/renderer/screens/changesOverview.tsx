import { h, useEffect, useRef, useState } from "../vendor/preact.js";
import { joinClasses } from "../ui/classNames.js";
import { Icon, IconButton } from "../ui/iconButton.js";
import { GENERAL_COMMENT_TARGET } from "../../common/review/reviewComments.js";
import { FileComment } from "./fileComment.js";
import { FileSection } from "./fileSection.js";
import type { ProjectModel } from "./projectModel.js";

interface ChangesOverviewProps {
  model: ProjectModel;
  isHidden: boolean;
}

export function ChangesOverview({ model, isHidden }: ChangesOverviewProps) {
  const overviewRef = useRef<HTMLElement>(null);
  const [isScrollable, setIsScrollable] = useState(false);
  const fileChanges = model.shownFileChanges.value;
  const hiddenFileCount = model.hiddenFileCount.value;
  const areHiddenFilesShown = model.areHiddenFilesShown.value;
  const isLoading = model.isLoadingChanges.value;

  function updateIsScrollable() {
    const overview = overviewRef.current!;
    setIsScrollable(overview.scrollHeight > overview.clientHeight);
  }

  function selectFileAtTop() {
    const overview = overviewRef.current!;
    updateIsScrollable();
    if (overview.scrollHeight <= overview.clientHeight) {
      model.selectedPath.value = undefined;
      return;
    }
    const expandedSections = [...overview.querySelectorAll<HTMLElement>(":scope > article:not(.collapsed)")];
    const overviewTop = overview.getBoundingClientRect().top;
    const sectionsAtOrAboveTop = expandedSections.filter((section) => section.getBoundingClientRect().top <= overviewTop);
    const topSection = sectionsAtOrAboveTop.at(-1) ?? expandedSections[0];
    model.selectedPath.value = topSection?.dataset.path;
  }

  useEffect(selectFileAtTop, [model.collapsedPaths.value]);

  useEffect(() => {
    const resizeObserver = new ResizeObserver(updateIsScrollable);
    resizeObserver.observe(overviewRef.current!);
    overviewRef.current!.querySelectorAll(":scope > article").forEach((section) => resizeObserver.observe(section));
    return () => resizeObserver.disconnect();
  }, [fileChanges]);

  return (
    <section class="changes-overview" hidden={isHidden} ref={overviewRef} onScroll={selectFileAtTop}>
      <ClaudeOverviewStatus model={model} />
      <FileComment model={model} target={GENERAL_COMMENT_TARGET} />
      {fileChanges.map((fileChange) => (
        <FileSection key={fileChange.changedFile.path} model={model} fileChange={fileChange} />
      ))}
      {isLoading && (
        <p class="loading-state" role="status">
          <span class="spinner" role="presentation" />
          Loading changes…
        </p>
      )}
      {model.loadError.value && <p class="empty-state" role="alert">Loading the changes failed: {model.loadError.value}</p>}
      {!isLoading && !model.loadError.value && fileChanges.length === 0 && (
        <p class="empty-state">{hiddenFileCount > 0 ? "All changed files are hidden." : "No changes."}</p>
      )}
      <div class="overview-actions">
        {(hiddenFileCount > 0 || areHiddenFilesShown) && (
          <IconButton
            name={areHiddenFilesShown ? "eyeOff" : "eye"}
            label={areHiddenFilesShown ? "Hide the hidden files" : `Show ${hiddenFileCount} hidden files`}
            onClick={() => (model.areHiddenFilesShown.value = !areHiddenFilesShown)}
          />
        )}
        <IconButton
          name="arrowUp"
          label="Scroll to top"
          class={joinClasses(!isScrollable && "invisible")}
          onClick={() => overviewRef.current!.scrollTo({ top: 0, behavior: "smooth" })}
        />
      </div>
    </section>
  );
}

function ClaudeOverviewStatus({ model }: { model: ProjectModel }) {
  const status = model.claudeStatus.value;
  if (status?.kind === "waiting") {
    return (
      <p class="overview-claude-status overview-claude-status-waiting" role="status">
        <span class="spinner" role="presentation" />
        Claude is working on your review…
      </p>
    );
  }
  if (status?.kind === "done") {
    return (
      <p class="overview-claude-status overview-claude-status-done" role="status">
        <Icon name="check" />
        <span class="overview-claude-status-text">Claude has replied to your review.</span>
        <IconButton name="x" label="Dismiss" onClick={() => (model.claudeStatus.value = undefined)} />
      </p>
    );
  }
  if (status?.kind === "failed") {
    return <p class="overview-claude-status overview-claude-status-failed" role="status">{status.message}</p>;
  }
  return null;
}
