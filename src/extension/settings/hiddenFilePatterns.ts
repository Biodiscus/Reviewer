import * as vscode from "vscode";
import { validateHiddenFilePatterns } from "../../common/settings/settings";

const HIDDEN_FILE_PATTERNS_SETTING = "reviewer.hiddenFilePatterns";

export function readHiddenFilePatterns(): string[] {
  const patterns = vscode.workspace.getConfiguration().get(HIDDEN_FILE_PATTERNS_SETTING);
  return validateHiddenFilePatterns(patterns);
}

export function onHiddenFilePatternsChanged(callback: () => void): vscode.Disposable {
  return vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration(HIDDEN_FILE_PATTERNS_SETTING)) {
      callback();
    }
  });
}
