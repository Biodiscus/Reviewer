import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildFileTree, sortInTreeOrder } from "../../common/files/fileTree";
import { parseDiff } from "../../common/git/diffLines";
import { applyFileEditToText, validateDeletedPaths, validateFileEdits, type FileEdit } from "../../common/review/fileEdits";
import { applySuggestionToText, validateSuggestionRequest } from "../../common/review/suggestion";
import type {
  ChangedFile,
  ClaudeStep,
  DiffLine,
  FileCommit,
  FileTreeNode,
  RecentEntry,
  ReviewReply,
} from "../../common/reviewerApi";
import type { ClaudeCli } from "../claude/claudeCli";
import { resolveProjectFilePath } from "../files/projectFilePath";
import { GitRepository } from "../git/gitRepository";
import type { SettingsStore } from "../storage/settingsStore";

export class ReviewService {
  constructor(
    private readonly findProject: (projectPath: unknown) => Promise<RecentEntry>,
    private readonly claudeCli: ClaudeCli,
    private readonly settingsStore: Pick<SettingsStore, "get">,
  ) {}

  async findProjectDirectory(projectPath: unknown): Promise<string> {
    const project = await this.findProject(projectPath);
    return project.kind === "folder" ? project.path : path.dirname(project.path);
  }

  async listChangedFiles(projectPath: unknown): Promise<ChangedFile[]> {
    const project = await this.findProject(projectPath);
    const repository = await this.openGitRepository(projectPath);
    const changedFiles =
      project.kind === "file" ? await repository.listChangedFile(project.path) : await repository.listChangedFiles();
    return sortInTreeOrder(changedFiles);
  }

  async getChangedFileTree(projectPath: unknown): Promise<FileTreeNode[]> {
    return buildFileTree(await this.listChangedFiles(projectPath));
  }

  async getFileDiff(projectPath: unknown, filePath: unknown): Promise<DiffLine[]> {
    const repository = await this.openGitRepository(projectPath);
    const changedFile = await this.findChangedFile(repository, filePath);
    return parseDiff(await repository.getFileDiff(changedFile));
  }

  async getFullFileDiff(projectPath: unknown, filePath: unknown): Promise<DiffLine[]> {
    const repository = await this.openGitRepository(projectPath);
    const changedFile = await this.findChangedFile(repository, filePath);
    return parseDiff(await repository.getFullFileDiff(changedFile));
  }

  async getFileCommits(projectPath: unknown, filePath: unknown): Promise<FileCommit[]> {
    const repository = await this.openGitRepository(projectPath);
    const changedFile = await this.findChangedFile(repository, filePath);
    return repository.listFileCommits(changedFile);
  }

  async getCommitFileDiff(projectPath: unknown, filePath: unknown, commitId: unknown): Promise<DiffLine[]> {
    const repository = await this.openGitRepository(projectPath);
    const changedFile = await this.findChangedFile(repository, filePath);
    const commits = await repository.listFileCommits(changedFile);
    const commit = commits.find((candidate) => candidate.id === commitId);
    if (!commit) {
      throw new Error(`Rejected request for a commit that did not change the file: ${commitId}`);
    }
    return parseDiff(await repository.getCommitFileDiff(changedFile, commit));
  }

  async applySuggestion(projectPath: unknown, filePath: unknown, request: unknown): Promise<void> {
    const validRequest = validateSuggestionRequest(request);
    const repository = await this.openGitRepository(projectPath);
    const changedFile = await this.findChangedFile(repository, filePath);
    const absolutePath = await repository.resolveFilePath(changedFile);
    const fileText = await readFile(absolutePath, "utf8");
    await writeFile(absolutePath, applySuggestionToText(fileText, validRequest));
  }

  async applyFileEdits(projectPath: unknown, request: unknown): Promise<void> {
    const edits = validateFileEdits(request);
    const projectDirectory = await this.findProjectDirectory(projectPath);
    const newTexts = new Map<string, string>();
    for (const edit of edits) {
      const absolutePath = await resolveProjectFilePath(projectDirectory, edit.path);
      const currentText = newTexts.get(absolutePath) ?? (await this.readTextForEdit(absolutePath, edit));
      newTexts.set(absolutePath, applyFileEditToText(currentText, edit));
    }
    for (const [absolutePath, newText] of newTexts) {
      await mkdir(path.dirname(absolutePath), { recursive: true });
      await writeFile(absolutePath, newText);
    }
  }

  async deleteFiles(projectPath: unknown, request: unknown): Promise<void> {
    const filePaths = validateDeletedPaths(request);
    const projectDirectory = await this.findProjectDirectory(projectPath);
    const absolutePaths: string[] = [];
    for (const filePath of filePaths) {
      absolutePaths.push(await resolveProjectFilePath(projectDirectory, filePath));
    }
    for (const absolutePath of absolutePaths) {
      await rm(absolutePath);
    }
  }

  async submitReview(
    projectPath: unknown,
    prompt: unknown,
    sendStep: (step: ClaudeStep) => void,
  ): Promise<ReviewReply[]> {
    if (typeof prompt !== "string" || prompt.trim() === "") {
      throw new Error("Rejected review submission without a prompt");
    }
    const { claudeModel, claudeEffort } = await this.settingsStore.get();
    const projectDirectory = await this.findProjectDirectory(projectPath);
    return this.claudeCli.replyToReview(projectDirectory, prompt, claudeModel, claudeEffort, sendStep);
  }

  private async openGitRepository(projectPath: unknown): Promise<GitRepository> {
    return new GitRepository(await this.findProjectDirectory(projectPath));
  }

  private async findChangedFile(repository: GitRepository, filePath: unknown): Promise<ChangedFile> {
    const changedFiles = await repository.listChangedFiles();
    const changedFile = changedFiles.find((candidate) => candidate.path === filePath);
    if (!changedFile) {
      throw new Error(`Rejected request for a file that is not changed: ${filePath}`);
    }
    return changedFile;
  }

  private async readTextForEdit(absolutePath: string, edit: FileEdit): Promise<string> {
    try {
      return await readFile(absolutePath, "utf8");
    } catch (error) {
      const isNewFile = (error as NodeJS.ErrnoException).code === "ENOENT" && edit.oldText === "";
      if (isNewFile) {
        return "";
      }
      throw error;
    }
  }
}
