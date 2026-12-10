import * as vscode from "vscode";
import type { Settings } from "../../common/reviewerApi";
import { buildEditorSettings } from "../../common/settings/editorSettings";

const SETTINGS_SECTION = "reviewer";

export function readEditorSettings(): Settings {
  const configuration = vscode.workspace.getConfiguration(SETTINGS_SECTION);
  try {
    return buildEditorSettings((name) => configuration.get(name));
  } catch (error) {
    // The webview cannot show anything before it has settings, so the editor reports the problem
    vscode.window.showErrorMessage(`Reviewer settings: ${(error as Error).message}`);
    throw error;
  }
}

export function onEditorSettingsChanged(callback: () => void): vscode.Disposable {
  return vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration(SETTINGS_SECTION)) {
      callback();
    }
  });
}
