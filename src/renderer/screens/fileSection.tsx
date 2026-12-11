import type { DiffLine } from "../../common/reviewerApi";
import { placeTargetsByRow } from "../../common/review/commentPlacement.js";
import { effect, h, useEffect, useRef, useState } from "../vendor/preact.js";
import { joinClasses } from "../ui/classNames.js";
import { IconButton } from "../ui/iconButton.js";
import { DiffView } from "./diffView.js";
import { FileComment, FileCommentButton } from "./fileComment.js";
import { HiddenFileMarker } from "./hiddenFileMarker.js";
import type { FileChange, ProjectModel } from "./projectModel.js";

interface FileSectionProps {
  model: ProjectModel;
  fileChange: FileChange;
}

export function FileSection({ model, fileChange }: FileSectionProps) {
  const { path } = fileChange.changedFile;
  const [isViewed, setIsViewed] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  // An effect instead of reading the signal while rendering: a reveal must not re-render every diff of the overview
  useEffect(
    () =>
      effect(() => {
        const revealRequest = model.revealRequest.value;
        if (revealRequest?.kind === "file" && revealRequest.path === path) {
          sectionRef.current!.scrollIntoView();
          model.revealRequest.value = undefined;
        }
      }),
    [model, path],
  );

  const shownLines = model.findShownLines(fileChange);
  const { targetsByRow, unplacedTargets } = placeTargetsByRow(shownLines, model.findLineTargets(path));
  const fileTarget = { path };
  const isCollapsed = model.collapsedPaths.value.has(path);
  return (
    <article class={joinClasses(isCollapsed && "collapsed")} data-path={path} ref={sectionRef}>
      <h2>
        <IconButton
          name="chevronDown"
          label="Collapse or expand this file"
          class="collapse-button"
          onClick={() => model.toggleSectionCollapsed(path)}
        />
        <span class="file-path" onClick={() => model.openFileFromTitle(path)}>
          {path}
        </span>
        {model.isFileHidden(path) && <HiddenFileMarker />}
        <span class="added-count">{`+${countLines(fileChange.diffLines, "added")}`}</span>
        <span class="removed-count">{`−${countLines(fileChange.diffLines, "removed")}`}</span>
        <label class="toggle-label">
          <input
            type="checkbox"
            checked={isViewed}
            onChange={(event) => {
              setIsViewed(event.currentTarget.checked);
              model.setSectionCollapsed(path, event.currentTarget.checked);
            }}
          />
          Viewed
        </label>
        <FileCommentButton model={model} target={fileTarget} />
      </h2>
      <FileComment model={model} target={fileTarget} />
      {unplacedTargets.map((target) => (
        <FileComment model={model} target={target} />
      ))}
      {!isCollapsed && <DiffView model={model} diffLines={shownLines} path={path} targetsByRow={targetsByRow} />}
    </article>
  );
}

function countLines(diffLines: DiffLine[], kind: DiffLine["kind"]): number {
  return diffLines.filter((diffLine) => diffLine.kind === kind).length;
}
