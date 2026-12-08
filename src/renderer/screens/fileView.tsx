import type { CommentTarget } from "../../common/review/reviewComments.js";
import { placeTargetsByRow } from "../../common/review/commentPlacement.js";
import { h } from "../vendor/preact.js";
import { DiffView } from "./diffView.js";
import { FileHistoryBar } from "./fileHistoryBar.js";
import type { ProjectModel } from "./projectModel.js";

const NO_TARGETS: ReadonlyMap<number, CommentTarget[]> = new Map();

interface FileViewProps {
  model: ProjectModel;
  path: string;
  isHidden: boolean;
  isReadOnly?: boolean;
}

export function FileView({ model, path, isHidden, isReadOnly = false }: FileViewProps) {
  const history = model.findFileHistory(path);
  return (
    <section class="file-view" hidden={isHidden}>
      <FileHistoryBar history={history} path={path} onOpenFile={model.openFileInEditor} />
      {history.selectedCommit.value ? (
        <DiffView model={model} diffLines={history.shownLines} path={path} targetsByRow={NO_TARGETS} isReadOnly />
      ) : (
        <WorkingTreeView model={model} path={path} isReadOnly={isReadOnly} />
      )}
    </section>
  );
}

function WorkingTreeView({ model, path, isReadOnly }: { model: ProjectModel; path: string; isReadOnly: boolean }) {
  const codeLines = model.findAllLines(path).filter((diffLine) => diffLine.kind !== "header" && diffLine.kind !== "hunk");
  const { targetsByRow } = placeTargetsByRow(codeLines, model.findLineTargets(path));
  return <DiffView model={model} diffLines={codeLines} path={path} targetsByRow={targetsByRow} isReadOnly={isReadOnly} />;
}
