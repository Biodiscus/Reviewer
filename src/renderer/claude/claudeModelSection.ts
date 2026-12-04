import { CLAUDE_EFFORTS, CLAUDE_MODEL_OPTIONS } from "../../common/claude/claudeModels.js";
import type { ClaudeEffort } from "../../common/reviewerApi";
import { createSpan } from "../ui/dom.js";
import { createIcon } from "../ui/icon.js";

const EFFORT_LABELS: Record<ClaudeEffort, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "Extra high",
  max: "Max",
};

const EFFORT_TICKS_ID = "claude-effort-ticks";

interface ClaudeModelChoice {
  model: string;
  effort: ClaudeEffort;
}

export function createClaudeModelSection(
  initialChoice: ClaudeModelChoice,
  onChange: (choice: ClaudeModelChoice) => Promise<void>,
): HTMLElement {
  const choice = { ...initialChoice };

  const modelButtons = CLAUDE_MODEL_OPTIONS.map((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "claude-model-option";
    button.setAttribute("role", "radio");
    button.dataset.model = option.id;
    button.append(
      createSpan("claude-model-label", option.label),
      createSpan("claude-model-description", option.description),
      createIcon("check"),
    );
    button.addEventListener("click", () => {
      choice.model = option.id;
      showChoice();
      onChange({ ...choice });
    });
    return button;
  });

  const modelList = document.createElement("div");
  modelList.setAttribute("role", "radiogroup");
  modelList.setAttribute("aria-label", "Model");
  modelList.append(...modelButtons);

  const effortLabel = document.createElement("span");
  const effortSlider = document.createElement("input");
  effortSlider.type = "range";
  effortSlider.min = "0";
  effortSlider.max = String(CLAUDE_EFFORTS.length - 1);
  effortSlider.step = "1";
  effortSlider.setAttribute("list", EFFORT_TICKS_ID);
  effortSlider.setAttribute("aria-label", "Effort");
  effortSlider.addEventListener("input", () => {
    choice.effort = CLAUDE_EFFORTS[effortSlider.valueAsNumber];
    showChoice();
  });
  effortSlider.addEventListener("change", (event) => {
    // The settings form saves on every change; this section saves through onChange instead
    event.stopPropagation();
    onChange({ ...choice });
  });

  const effortTicks = document.createElement("datalist");
  effortTicks.id = EFFORT_TICKS_ID;
  effortTicks.append(...CLAUDE_EFFORTS.map((_, index) => new Option("", String(index))));

  const effortRow = document.createElement("div");
  effortRow.className = "claude-effort";
  effortRow.append(effortLabel, effortSlider, effortTicks);

  function showChoice(): void {
    for (const button of modelButtons) {
      button.setAttribute("aria-checked", String(button.dataset.model === choice.model));
    }
    effortSlider.value = String(CLAUDE_EFFORTS.indexOf(choice.effort));
    effortLabel.textContent = `Effort (${EFFORT_LABELS[choice.effort]})`;
  }
  showChoice();

  const section = document.createElement("div");
  section.className = "claude-model";
  section.append(modelList, effortRow);
  return section;
}
