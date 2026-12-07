import assert from "node:assert/strict";
import { test } from "node:test";
import { buildWebviewHtml } from "../../../src/extension/webview/webviewHtml";

const resources = {
  contentSecurityPolicySource: "https://webview.test",
  scriptUri: "https://webview.test/index.js",
  stylesheetUri: "https://webview.test/styles.css",
  themeStylesheetUri: "https://webview.test/vscode-theme.css",
  projectPath: "/home/me/project",
};

test("the page loads the renderer script and the stylesheet from the webview", () => {
  const html = buildWebviewHtml(resources);

  assert.match(html, /<script type="module" src="https:\/\/webview\.test\/index\.js">/);
  assert.match(html, /<link rel="stylesheet" href="https:\/\/webview\.test\/styles\.css"/);
});

test("the theme stylesheet comes after the stylesheet so it can override the tokens", () => {
  const html = buildWebviewHtml(resources);

  assert.ok(html.indexOf("vscode-theme.css") > html.indexOf("styles.css"));
});

test("the content security policy only allows scripts from the webview source", () => {
  const html = buildWebviewHtml(resources);

  assert.match(html, /default-src 'none'/);
  assert.match(html, /script-src https:\/\/webview\.test 'wasm-unsafe-eval'/);
});

test("the project path is handed to the renderer without breaking out of the attribute", () => {
  const html = buildWebviewHtml({ ...resources, projectPath: '/a"b<c&d' });

  assert.match(html, /data-project-path="\/a&quot;b&lt;c&amp;d"/);
});
