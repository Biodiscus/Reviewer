import type { ChangedFile, FileTreeNode } from "../reviewerApi";

const PATH_SEPARATOR = "/";

export function buildFileTree(changedFiles: ChangedFile[]): FileTreeNode[] {
  const root: FileTreeNode[] = [];
  for (const changedFile of changedFiles) {
    const folderNames = changedFile.path.split(PATH_SEPARATOR);
    const fileName = folderNames.pop() as string;
    const siblings = folderNames.reduce(findOrAddFolder, root);
    siblings.push({ kind: "file", name: fileName, changedFile });
  }
  return sortFoldersFirst(root.map(mergeSingleChildFolders));
}

function findOrAddFolder(siblings: FileTreeNode[], folderName: string): FileTreeNode[] {
  const existing = siblings.find((node) => node.kind === "folder" && node.name === folderName);
  if (existing?.kind === "folder") {
    return existing.children;
  }
  const folder: FileTreeNode = { kind: "folder", name: folderName, children: [] };
  siblings.push(folder);
  return folder.children;
}

// GitHub shows a folder that only contains one folder as a single "a/b" row
function mergeSingleChildFolders(node: FileTreeNode): FileTreeNode {
  if (node.kind === "file") {
    return node;
  }
  const children = node.children.map(mergeSingleChildFolders);
  const onlyChild = children.length === 1 ? children[0] : undefined;
  if (onlyChild?.kind === "folder") {
    return { kind: "folder", name: `${node.name}${PATH_SEPARATOR}${onlyChild.name}`, children: onlyChild.children };
  }
  return { kind: "folder", name: node.name, children: sortFoldersFirst(children) };
}

function sortFoldersFirst(nodes: FileTreeNode[]): FileTreeNode[] {
  const folders = nodes.filter((node) => node.kind === "folder");
  const files = nodes.filter((node) => node.kind === "file");
  return [...folders, ...files];
}

export function listFilePaths(nodes: FileTreeNode[]): string[] {
  return listChangedFiles(nodes).map((changedFile) => changedFile.path);
}

export function filterFileTree(nodes: FileTreeNode[], isShown: (path: string) => boolean): FileTreeNode[] {
  return nodes.flatMap((node): FileTreeNode[] => {
    if (node.kind === "file") {
      return isShown(node.changedFile.path) ? [node] : [];
    }
    const children = filterFileTree(node.children, isShown);
    return children.length > 0 ? [{ ...node, children }] : [];
  });
}

export function sortInTreeOrder(changedFiles: ChangedFile[]): ChangedFile[] {
  return listChangedFiles(buildFileTree(changedFiles));
}

function listChangedFiles(nodes: FileTreeNode[]): ChangedFile[] {
  return nodes.flatMap((node) => (node.kind === "folder" ? listChangedFiles(node.children) : [node.changedFile]));
}
