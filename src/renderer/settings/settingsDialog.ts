import { isMonospacedFont } from "../../common/settings/fontFamily.js";
import type { Accent, ReviewerApi, Theme } from "../../common/reviewerApi";
import { applyAccent } from "./accent.js";
import { createClaudeAccountSection } from "../claude/claudeAccountSection.js";
import { createClaudeModelSection } from "../claude/claudeModelSection.js";
import { measureTextWidth } from "./fontMeasurer.js";
import { createIconButton } from "../ui/icon.js";
import { listInstalledFontFamilies, showFontOptions } from "./fontSelect.js";
import { createKeymapEditor } from "./keymapEditor.js";
import { listenForShortcuts } from "../shortcuts.js";
import { createUpdateSection } from "../updates/updateSection.js";

const THEME_LABELS: Record<Theme, string> = { system: "System", light: "Light", dark: "Dark" };

const ACCENT_LABELS: Record<Accent, string> = { green: "Green", blue: "Blue", purple: "Purple", orange: "Orange" };

interface SettingsCategory {
  label: string;
  content: HTMLElement[];
  isFirstIntegration?: boolean;
}

export class SettingsDialog {
  private dialog?: HTMLDialogElement;

  constructor(private readonly reviewerApi: ReviewerApi) {}

  async open(): Promise<void> {
    if (this.dialog?.open) {
      return;
    }
    this.dialog = await this.createDialog();
    document.body.append(this.dialog);
    this.dialog.showModal();
  }

  private async createDialog(): Promise<HTMLDialogElement> {
    const { reviewerApi } = this;
    const settings = await reviewerApi.getSettings();

    const themeSelect = createThemeSelect(settings.theme);
    const accentSelect = createAccentSelect(settings.accent);
    const uiScalePercentInput = createNumberInput(settings.uiScalePercent, 50, 200);
    const diffFontSizeInput = createNumberInput(settings.diffFontSize, 8, 32);
    const tabSizeInput = createNumberInput(settings.tabSize, 1, 16);
    const installedFontFamilies = await listInstalledFontFamilies();
    const monospacedFontFamilies = installedFontFamilies.filter((fontFamily) =>
      isMonospacedFont(fontFamily, measureTextWidth),
    );
    const diffFontFamilySelect = document.createElement("select");
    const showOnlyMonospaceFontsInput = createCheckbox(settings.showOnlyMonospaceFonts);
    const showFontFamilyOptions = () => {
      const fontFamilies = showOnlyMonospaceFontsInput.checked ? monospacedFontFamilies : installedFontFamilies;
      showFontOptions(diffFontFamilySelect, fontFamilies, diffFontFamilySelect.value || settings.diffFontFamily);
    };
    showFontFamilyOptions();
    showOnlyMonospaceFontsInput.addEventListener("change", showFontFamilyOptions);
    const showFontLigaturesInput = createCheckbox(settings.showFontLigatures);
    const showContextLinesInput = createCheckbox(settings.showContextLines);
    const markViewedOnScrollInput = createCheckbox(settings.markViewedOnScroll);
    const hiddenFilePatternsInput = createTextInput(settings.hiddenFilePatterns.join(", "));
    const openProjectsInNewWindowInput = createCheckbox(settings.openProjectsInNewWindow);
    const recentListSizeInput = createNumberInput(settings.recentListSize, 1, 50);
    const checkForUpdatesOnStartupInput = createCheckbox(settings.checkForUpdatesOnStartup);
    const autoSendReviewInput = createCheckbox(settings.autoSendReview);
    const autoSendDelaySecondsInput = createNumberInput(settings.autoSendDelaySeconds, 1, 300);
    const showAutoSendDelayState = () => {
      autoSendDelaySecondsInput.disabled = !autoSendReviewInput.checked;
    };
    showAutoSendDelayState();
    autoSendReviewInput.addEventListener("change", showAutoSendDelayState);
    const gravatarEmailInput = createEmailInput(settings.gravatarEmail);

    let keymap = settings.keymap;
    const keymapEditor = createKeymapEditor(keymap, async (changedKeymap) => {
      keymap = changedKeymap;
      await saveSettings();
    });

    let claudeChoice = { model: settings.claudeModel, effort: settings.claudeEffort };
    const claudeModelSection = createClaudeModelSection(claudeChoice, async (changedChoice) => {
      claudeChoice = changedChoice;
      await saveSettings();
    });

    const categories: SettingsCategory[] = [
      {
        label: "General",
        content: [
          createField("Theme", themeSelect),
          createField("Accent colour", accentSelect),
          createField("Interface scale (%)", uiScalePercentInput),
          createField("Open projects in a new window", openProjectsInNewWindowInput),
          createField("Recent list size", recentListSizeInput),
          createField("Send the review automatically when inactive", autoSendReviewInput),
          createField("Seconds of inactivity before sending", autoSendDelaySecondsInput),
        ],
      },
      {
        label: "Diff",
        content: [
          createField("Diff font", diffFontFamilySelect),
          createField("Only show monospace fonts", showOnlyMonospaceFontsInput),
          createField("Show font ligatures (for example === as ≡)", showFontLigaturesInput),
          createField("Diff font size (px)", diffFontSizeInput),
          createField("Tab width (spaces)", tabSizeInput),
          createField("Show unchanged context lines", showContextLinesInput),
          createField("Mark a file as viewed when scrolling past it", markViewedOnScrollInput),
        ],
      },
      {
        label: "Files",
        content: [
          createField("Hidden files (comma separated globs)", hiddenFilePatternsInput),
        ],
      },
      { label: "Keymap", content: [keymapEditor] },
      {
        label: "Updates",
        content: [
          createField("Check for updates on startup", checkForUpdatesOnStartupInput),
          createUpdateSection(reviewerApi),
        ],
      },
      {
        label: "Claude",
        content: [createClaudeAccountSection(reviewerApi), claudeModelSection],
        isFirstIntegration: true,
      },
      { label: "Gravatar", content: [createField("Email (your avatar in review comments)", gravatarEmailInput)] },
    ];

    const form = document.createElement("form");
    const categoryNavigation = createCategoryNavigation(categories, form);
    form.addEventListener("submit", (event) => event.preventDefault());
    form.addEventListener("change", saveSettings);

    async function saveSettings(): Promise<void> {
      if (!form.reportValidity()) {
        return;
      }
      applyAccent(accentSelect.value as Accent);
      await reviewerApi.saveSettings({
        theme: themeSelect.value as Theme,
        accent: accentSelect.value as Accent,
        uiScalePercent: uiScalePercentInput.valueAsNumber,
        diffFontSize: diffFontSizeInput.valueAsNumber,
        tabSize: tabSizeInput.valueAsNumber,
        diffFontFamily: diffFontFamilySelect.value,
        showOnlyMonospaceFonts: showOnlyMonospaceFontsInput.checked,
        showFontLigatures: showFontLigaturesInput.checked,
        showContextLines: showContextLinesInput.checked,
        markViewedOnScroll: markViewedOnScrollInput.checked,
        hiddenFilePatterns: hiddenFilePatternsInput.value.split(",").map((pattern) => pattern.trim()),
        openProjectsInNewWindow: openProjectsInNewWindowInput.checked,
        recentListSize: recentListSizeInput.valueAsNumber,
        checkForUpdatesOnStartup: checkForUpdatesOnStartupInput.checked,
        gravatarEmail: gravatarEmailInput.value,
        claudeModel: claudeChoice.model,
        claudeEffort: claudeChoice.effort,
        autoSendReview: autoSendReviewInput.checked,
        autoSendDelaySeconds: autoSendDelaySecondsInput.valueAsNumber,
        keymap,
      });
    }

    const settingsView = document.createElement("dialog");
    settingsView.className = "settings";
    const closeDialog = () => settingsView.close();
    settingsView.addEventListener("close", () => settingsView.remove());

    const closeButton = createIconButton("x", "Close");
    closeButton.addEventListener("click", closeDialog);

    const heading = document.createElement("h1");
    heading.textContent = "Settings";

    const header = document.createElement("header");
    header.append(heading, closeButton);

    const settingsBody = document.createElement("div");
    settingsBody.className = "settings-body";
    settingsBody.append(categoryNavigation, form);
    settingsView.append(header, settingsBody);
    listenForShortcuts(settingsView, () => keymap, new Map([["closeSettings", closeDialog]]));
    return settingsView;
  }
}

function createCategoryNavigation(categories: SettingsCategory[], form: HTMLFormElement): HTMLElement {
  const sections = categories.map((category) => {
    const heading = document.createElement("h2");
    heading.textContent = category.label;
    const section = document.createElement("section");
    section.append(heading, ...category.content);
    return section;
  });
  form.append(...sections);

  const buttons = categories.map((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = category.label;
    button.classList.toggle("integrations-start", category.isFirstIntegration === true);
    return button;
  });

  function showCategory(selectedIndex: number): void {
    sections.forEach((section, index) => (section.hidden = index !== selectedIndex));
    buttons.forEach((button, index) => button.classList.toggle("selected", index === selectedIndex));
  }
  buttons.forEach((button, index) => button.addEventListener("click", () => showCategory(index)));
  showCategory(0);

  const navigation = document.createElement("nav");
  navigation.append(...buttons);
  return navigation;
}

function createThemeSelect(selectedTheme: Theme): HTMLSelectElement {
  const select = document.createElement("select");
  for (const [theme, label] of Object.entries(THEME_LABELS)) {
    select.append(new Option(label, theme, false, theme === selectedTheme));
  }
  return select;
}

function createAccentSelect(selectedAccent: Accent): HTMLSelectElement {
  const select = document.createElement("select");
  for (const [accent, label] of Object.entries(ACCENT_LABELS)) {
    select.append(new Option(label, accent, false, accent === selectedAccent));
  }
  return select;
}

function createNumberInput(value: number, min: number, max: number): HTMLInputElement {
  const input = document.createElement("input");
  input.type = "number";
  input.step = "1";
  input.min = String(min);
  input.max = String(max);
  input.required = true;
  input.value = String(value);
  return input;
}

function createTextInput(value: string): HTMLInputElement {
  const input = document.createElement("input");
  input.type = "text";
  input.value = value;
  return input;
}

function createEmailInput(value: string): HTMLInputElement {
  const input = document.createElement("input");
  input.type = "email";
  input.value = value;
  return input;
}

function createCheckbox(isChecked: boolean): HTMLInputElement {
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = isChecked;
  return input;
}

function createField(label: string, input: HTMLElement): HTMLElement {
  const field = document.createElement("label");
  field.append(label, input);
  return field;
}
