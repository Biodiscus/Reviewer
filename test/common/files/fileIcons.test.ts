import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { getFileIconPath } from "../../../src/common/files/fileIcons";

const REPOSITORY_ROOT = path.resolve(__dirname, "..", "..", "..", "..", "..");

test("a file gets the icon of its language", () => {
  assert.equal(getFileIconPath("src/app/main.ts"), "assets/file-icons/typescript.svg");
  assert.equal(getFileIconPath("src/app/View.TSX"), "assets/file-icons/react_ts.svg");
});

test("a well-known file name wins over its extension", () => {
  assert.equal(getFileIconPath("package.json"), "assets/file-icons/nodejs.svg");
  assert.equal(getFileIconPath("docs/README.md"), "assets/file-icons/readme.svg");
  assert.equal(getFileIconPath("Dockerfile"), "assets/file-icons/docker.svg");
  assert.equal(getFileIconPath(".gitignore"), "assets/file-icons/git.svg");
});

test("an unknown file gets the plain file icon", () => {
  assert.equal(getFileIconPath("notes.unknownextension"), "assets/file-icons/file.svg");
  assert.equal(getFileIconPath("NOTES"), "assets/file-icons/file.svg");
});

test("every icon the mapping can return exists in the assets folder", () => {
  const samplePaths = ["a.ts", "a.tsx", "a.js", "a.jsx", "a.py", "a.rs", "a.go", "a.java", "a.kt", "a.cs", "a.c", "a.cpp", "a.h", "a.hpp", "a.swift", "a.rb", "a.php", "a.html", "a.css", "a.scss", "a.json", "a.yaml", "a.toml", "a.md", "a.xml", "a.sh", "a.ps1", "a.sql", "a.lua", "a.dart", "a.vue", "a.svelte", "a.gradle", "a.graphql", "a.png", "a.svg", "a.pdf", "a.lock", "a.zip", "a.woff", "a.mp4", "a.mp3", "a.txt", "a.pem", "a.ini", "package.json", "package-lock.json", "Dockerfile", "Makefile", "LICENSE", "README", ".gitignore", ".env", "unknown"];

  for (const samplePath of samplePaths) {
    const iconPath = path.join(REPOSITORY_ROOT, getFileIconPath(samplePath));
    assert.ok(existsSync(iconPath), `${samplePath} maps to a missing icon: ${iconPath}`);
  }
});
