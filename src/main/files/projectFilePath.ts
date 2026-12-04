import path from "node:path";

export function resolveProjectFilePath(projectDirectory: string, filePath: string): string {
  const absolutePath = path.resolve(projectDirectory, filePath);
  const pathInProject = path.relative(projectDirectory, absolutePath);
  const [firstFolder] = pathInProject.split(path.sep);
  const isOutsideProject = firstFolder === ".." || path.isAbsolute(pathInProject);
  if (isOutsideProject || pathInProject === "" || firstFolder === ".git") {
    throw new Error(`Rejected an edit of a file that is not a project file: ${filePath}`);
  }
  return absolutePath;
}
