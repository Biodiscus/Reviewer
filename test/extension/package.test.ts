import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { CLAUDE_EFFORTS, CLAUDE_MODEL_OPTIONS } from "../../src/common/claude/claudeModels";
import { buildEditorSettings, EDITOR_SETTING_NAMES } from "../../src/common/settings/editorSettings";
import { DEFAULT_SETTINGS } from "../../src/common/settings/settings";

const manifest = JSON.parse(readFileSync(path.join(process.cwd(), "src/extension/package.json"), "utf8"));
const properties = manifest.contributes.configuration.properties;

test("the extension offers every editor setting with the same default as the app", () => {
  const offered = Object.entries<{ default: unknown }>(properties).map(([key, property]) => [key, property.default]);

  const expected = EDITOR_SETTING_NAMES.map((name) => [`reviewer.${name}`, DEFAULT_SETTINGS[name]]);

  assert.deepEqual(Object.fromEntries(offered), Object.fromEntries(expected));
});

test("the extension offers the same Claude models and efforts as the app", () => {
  const models = properties["reviewer.claudeModel"].enum;
  const efforts = properties["reviewer.claudeEffort"].enum;

  assert.deepEqual(models, CLAUDE_MODEL_OPTIONS.map((model) => model.id));
  assert.deepEqual(efforts, CLAUDE_EFFORTS);
});

test("configured editor settings replace the app defaults", () => {
  const settings = buildEditorSettings((name) => (name === "tabSize" ? 2 : DEFAULT_SETTINGS[name]));

  assert.deepEqual(settings, { ...DEFAULT_SETTINGS, tabSize: 2 });
});

test("an invalid editor setting is rejected", () => {
  assert.throws(() => buildEditorSettings((name) => (name === "tabSize" ? 99 : DEFAULT_SETTINGS[name])), /tabSize/);
});
