import { lstat, realpath } from "node:fs/promises";
import path from "node:path";

const GIT_FOLDER_NAME = ".git";

// The single gate for every file Claude may change or delete. It returns the real location on disk, with all
// symbolic links followed, and throws unless that location is a file inside the project folder.
export async function resolveProjectFilePath(projectDirectory: string, filePath: string): Promise<string> {
  const realProjectDirectory = await findRealPath(path.resolve(projectDirectory));
  const realFilePath = await findRealPath(path.resolve(realProjectDirectory, filePath));
  const pathInProject = path.relative(realProjectDirectory, realFilePath);
  const [firstFolder] = pathInProject.split(path.sep);
  const isOutsideProject = firstFolder === ".." || path.isAbsolute(pathInProject);
  const isGitFolder = firstFolder.toLowerCase() === GIT_FOLDER_NAME;
  if (isOutsideProject || pathInProject === "" || isGitFolder) {
    throw new Error(`Rejected a change of a file that is not a project file: ${filePath}`);
  }
  return realFilePath;
}

// Follows links like realpath, but also works for a file or folder that does not exist yet
async function findRealPath(absolutePath: string): Promise<string> {
  try {
    return await realpath(absolutePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
    await rejectDanglingLink(absolutePath);
    const realParent = await findRealPath(path.dirname(absolutePath));
    return path.join(realParent, path.basename(absolutePath));
  }
}

// A link to a missing target looks like a missing path, but writing through it creates the target elsewhere
async function rejectDanglingLink(absolutePath: string): Promise<void> {
  try {
    await lstat(absolutePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return;
    }
    throw error;
  }
  throw new Error(`Rejected a link that points to a missing target: ${absolutePath}`);
}
