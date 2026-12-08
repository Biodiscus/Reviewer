export interface WebviewResources {
  contentSecurityPolicySource: string;
  scriptUri: string;
  stylesheetUri: string;
  themeStylesheetUri: string;
  projectPath?: string;
  filePath?: string;
}

function escapeHtmlAttribute(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

export function buildWebviewHtml(resources: WebviewResources): string {
  const source = resources.contentSecurityPolicySource;
  // 'wasm-unsafe-eval' is needed by the syntax highlighter's WebAssembly grammar engine
  const contentSecurityPolicy = [
    "default-src 'none'",
    `style-src ${source}`,
    `script-src ${source} 'wasm-unsafe-eval'`,
    `img-src ${source} https://www.gravatar.com`,
    `font-src ${source}`,
  ].join("; ");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy}" />
    <title>Reviewer</title>
    <link rel="stylesheet" href="${resources.stylesheetUri}" />
    <link rel="stylesheet" href="${resources.themeStylesheetUri}" />
    <script type="module" src="${resources.scriptUri}"></script>
  </head>
  <body data-project-path="${escapeHtmlAttribute(resources.projectPath ?? "")}" data-file-path="${escapeHtmlAttribute(resources.filePath ?? "")}">
    <div id="screen"></div>
  </body>
</html>
`;
}
