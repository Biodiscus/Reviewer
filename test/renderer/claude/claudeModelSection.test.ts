import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { CLAUDE_EFFORTS, CLAUDE_MODEL_OPTIONS } from "../../../src/common/claude/claudeModels";
import { createClaudeModelSection } from "../../../src/renderer/claude/claudeModelSection.js";

function createSection() {
  const onChange = mock.fn(async (_choice: { model: string; effort: string }) => {});
  const section = createClaudeModelSection({ model: CLAUDE_MODEL_OPTIONS[0].id, effort: "medium" }, onChange);
  return { section, onChange };
}

test("the chosen model is the checked one", () => {
  const { section } = createSection();

  const checked = [...section.querySelectorAll("[role=radio]")].map((button) => button.getAttribute("aria-checked"));
  assert.deepEqual(checked, CLAUDE_MODEL_OPTIONS.map((_, index) => String(index === 0)));
});

test("choosing another model checks it and reports the choice", () => {
  const { section, onChange } = createSection();
  const otherModel = CLAUDE_MODEL_OPTIONS[1];

  section.querySelectorAll<HTMLElement>("[role=radio]")[1].click();

  assert.equal(section.querySelectorAll("[aria-checked=true]").length, 1);
  assert.deepEqual(onChange.mock.calls[0].arguments, [{ model: otherModel.id, effort: "medium" }]);
});

test("the effort slider shows the chosen effort", () => {
  const { section } = createSection();

  const slider = section.querySelector<HTMLInputElement>("input[type=range]")!;
  assert.equal(slider.value, String(CLAUDE_EFFORTS.indexOf("medium")));
  assert.equal(section.querySelector(".claude-effort span")!.textContent, "Effort (Medium)");
});

test("moving the slider updates the label and reports the effort once it is released", () => {
  const { section, onChange } = createSection();
  const slider = section.querySelector<HTMLInputElement>("input[type=range]")!;

  slider.value = String(CLAUDE_EFFORTS.indexOf("max"));
  slider.dispatchEvent(new Event("input"));
  assert.equal(section.querySelector(".claude-effort span")!.textContent, "Effort (Max)");
  assert.equal(onChange.mock.callCount(), 0);

  slider.dispatchEvent(new Event("change"));
  assert.equal(onChange.mock.calls[0].arguments[0].effort, "max");
});

test("the slider change does not reach the settings form, which would save twice", () => {
  const { section } = createSection();
  const formChange = mock.fn();
  const form = document.createElement("form");
  form.addEventListener("change", formChange);
  form.append(section);

  section.querySelector("input[type=range]")!.dispatchEvent(new Event("change", { bubbles: true }));

  assert.equal(formChange.mock.callCount(), 0);
});
