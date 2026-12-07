// Assembles the VS Code extension, ready for `vsce package`, in dist/vscode-extension.
import { build } from "esbuild";
import { constants, copyFileSync, cpSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";

const repositoryRoot = path.resolve(import.meta.dirname, "..");
const outputDirectory = path.join(repositoryRoot, "dist", "vscode-extension");

function repositoryPath(...segments) {
  return path.join(repositoryRoot, ...segments);
}

function outputPath(...segments) {
  return path.join(outputDirectory, ...segments);
}

function copyIntoOutput(sourcePath, outputSegments) {
  mkdirSync(path.dirname(outputPath(...outputSegments)), { recursive: true });
  copyFileSync(sourcePath, outputPath(...outputSegments));
}

async function bundleExtensionCode() {
  await build({
    entryPoints: [repositoryPath("src", "extension", "extension.ts")],
    outfile: outputPath("extension.js"),
    bundle: true,
    platform: "node",
    format: "cjs",
    external: ["vscode"],
    sourcemap: true,
  });
}

function copyRenderer() {
  const isSourceMap = (sourcePath) => sourcePath.endsWith(".map");
  cpSync(repositoryPath("dist", "renderer"), outputPath("dist", "renderer"), {
    recursive: true,
    filter: (sourcePath) => !isSourceMap(sourcePath),
  });
  copyIntoOutput(repositoryPath("styles.css"), ["styles.css"]);
  copyIntoOutput(repositoryPath("vscode-theme.css"), ["vscode-theme.css"]);
}

function copyMarketplaceFiles() {
  copyIntoOutput(repositoryPath("src", "extension", "package.json"), ["package.json"]);
  copyIntoOutput(repositoryPath("src", "extension", "README.md"), ["README.md"]);
  copyIntoOutput(repositoryPath("LICENSE"), ["LICENSE"]);
  copyIntoOutput(repositoryPath("build", "icons", "128x128.png"), ["icon.png"]);
  cpSync(repositoryPath("src", "extension", "media"), outputPath("media"), { recursive: true });
}

function copyClaudeExecutable() {
  const claudeExecutable = repositoryPath("node_modules", "@anthropic-ai", "claude-code", "bin", "claude.exe");
  mkdirSync(outputPath("bin"), { recursive: true });
  // Clones the file where the file system can, because the binary is hundreds of megabytes
  copyFileSync(claudeExecutable, outputPath("bin", "claude.exe"), constants.COPYFILE_FICLONE);
}

rmSync(outputDirectory, { recursive: true, force: true });
await bundleExtensionCode();
copyRenderer();
copyMarketplaceFiles();
copyClaudeExecutable();
