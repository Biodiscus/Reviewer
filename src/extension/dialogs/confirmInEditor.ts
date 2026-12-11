import * as vscode from "vscode";

const CONFIRM_LABEL = "Yes";

export async function confirmInEditor(message: string): Promise<boolean> {
  const choice = await vscode.window.showWarningMessage(message, { modal: true }, CONFIRM_LABEL);
  return choice === CONFIRM_LABEL;
}
