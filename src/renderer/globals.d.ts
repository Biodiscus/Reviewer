interface Window {
  reviewerApi: import("../common/reviewerApi").ReviewerApi;
  queryLocalFonts(): Promise<{ family: string }[]>;
}

declare function acquireVsCodeApi(): import("./vscode/webviewChannel").VsCodeApi;
