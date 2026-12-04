import { placeTargetsByRow } from "../../common/review/commentPlacement.js";
import { h } from "../vendor/preact.js";
import { DiffView } from "./diffView.js";
import type { ProjectModel } from "./projectModel.js";

interface FileViewProps {
  model: ProjectModel;
  path: string;
  isHidden: boolean;
}

export function FileView({ model, path, isHidden }: FileViewProps) {
  const codeLines = model.findAllLines(path).filter((diffLine) => diffLine.kind !== "header" && diffLine.kind !== "hunk");
  const { targetsByRow } = placeTargetsByRow(codeLines, model.findLineTargets(path));
  return (
    <section class="file-view" hidden={isHidden}>
      <DiffView model={model} diffLines={codeLines} path={path} targetsByRow={targetsByRow} />
    </section>
  );
}
