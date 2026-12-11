import type { FileTreeNode } from "../../common/reviewerApi";
import { getFileIconPath } from "../../common/files/fileIcons.js";
import { getChangeKind, type ChangeKind } from "../../common/git/gitStatus.js";
import { h } from "../vendor/preact.js";
import { joinClasses } from "../ui/classNames.js";
import { Icon } from "../ui/iconButton.js";
import { HiddenFileMarker } from "./hiddenFileMarker.js";
import type { ProjectModel } from "./projectModel.js";

type FolderNode = Extract<FileTreeNode, { kind: "folder" }>;
type FileNode = Extract<FileTreeNode, { kind: "file" }>;

const CHANGE_DISPLAYS: Record<ChangeKind, { letter: string; label: string }> = {
  added: { letter: "A", label: "Added" },
  modified: { letter: "M", label: "Modified" },
  deleted: { letter: "D", label: "Deleted" },
  renamed: { letter: "R", label: "Renamed" },
  copied: { letter: "C", label: "Copied" },
  conflict: { letter: "U", label: "Conflict" },
  changed: { letter: "T", label: "Changed" },
};

export function FileExplorer({ model }: { model: ProjectModel }) {
  return (
    <nav class="file-explorer">
      <TreeList model={model} nodes={model.shownFileTree.value} />
    </nav>
  );
}

function TreeList({ model, nodes }: { model: ProjectModel; nodes: FileTreeNode[] }) {
  return (
    <ul>
      {nodes.map((node) =>
        node.kind === "folder" ? (
          <FolderItem key={node.name} model={model} folder={node} />
        ) : (
          <FileItem key={node.changedFile.path} model={model} file={node} />
        ),
      )}
    </ul>
  );
}

function FolderItem({ model, folder }: { model: ProjectModel; folder: FolderNode }) {
  return (
    <li>
      <details open>
        <summary>
          <Icon name="chevronDown" class="disclosure-icon" />
          <Icon name="folder" />
          {folder.name}
        </summary>
        <TreeList model={model} nodes={folder.children} />
      </details>
    </li>
  );
}

function FileItem({ model, file }: { model: ProjectModel; file: FileNode }) {
  const { path, status } = file.changedFile;
  const changeKind = getChangeKind(status);
  const { letter, label } = CHANGE_DISPLAYS[changeKind];
  return (
    <li
      class={joinClasses("file", model.selectedPath.value === path && "selected")}
      title={path}
      onClick={() => model.selectFile(path)}
    >
      <img class="file-type-icon" src={getFileIconPath(path)} alt="" />
      <span class="file-name">{file.name}</span>
      {model.isFileHidden(path) && <HiddenFileMarker />}
      {model.viewedPaths.value.has(path) && <ViewedMarker />}
      <span class="file-status" data-change={changeKind} title={label} aria-label={label}>
        {letter}
      </span>
    </li>
  );
}

function ViewedMarker() {
  return (
    <span class="viewed-marker" title="Viewed" aria-label="Viewed">
      <Icon name="eye" />
    </span>
  );
}
