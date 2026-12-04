import { isMonospacedFont } from "../../common/fontFamily.js";
import type { ReviewerApi, Theme } from "../../common/reviewerApi";
import { measureTextWidth } from "../fontMeasurer.js";
import { createIconButton } from "../icon.js";
import { listInstalledFontFamilies, showFontOptions } from "../fontSelect.js";
import { createKeymapEditor } from "../keymapEditor.js";
import type { Screen, ScreenNavigator } from "../screenNavigator.js";
import { listenForShortcuts } from "../shortcuts.js";

const THEME_LABELS: Record<Theme, string> = { system: "System", light: "Light", dark: "Dark" };

export class SettingsScreen implements Screen {
  constructor(
    private readonly reviewerApi: ReviewerApi,
    private readonly screenNavigator: ScreenNavigator,
    private readonly previousScreen: Screen,
  ) {}

  async render(): Promise<HTMLElement> {
    const { reviewerApi, screenNavigator, previousScreen } = this;
    const settings = await reviewerApi.getSettings();

    const themeSelect = createThemeSelect(settings.theme);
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
    const openProjectsInNewWindowInput = createCheckbox(settings.openProjectsInNewWindow);
    const recentListSizeInput = createNumberInput(settings.recentListSize, 1, 50);

    let keymap = settings.keymap;
    const keymapEditor = createKeymapEditor(keymap, async (changedKeymap) => {
      keymap = changedKeymap;
      await saveSettings();
    });

    const form = document.createElement("form");
    form.append(
      createField("Theme", themeSelect),
      createField("Diff font", diffFontFamilySelect),
      createField("Only show monospace fonts", showOnlyMonospaceFontsInput),
      createField("Show font ligatures (for example === as ≡)", showFontLigaturesInput),
      createField("Diff font size (px)", diffFontSizeInput),
      createField("Tab width (spaces)", tabSizeInput),
      createField("Show unchanged context lines", showContextLinesInput),
      createField("Open projects in a new window", openProjectsInNewWindowInput),
      createField("Recent list size", recentListSizeInput),
      keymapEditor,
    );
    form.addEventListener("submit", (event) => event.preventDefault());
    form.addEventListener("change", saveSettings);

    async function saveSettings(): Promise<void> {
      if (!form.reportValidity()) {
        return;
      }
      await reviewerApi.saveSettings({
        theme: themeSelect.value as Theme,
        diffFontSize: diffFontSizeInput.valueAsNumber,
        tabSize: tabSizeInput.valueAsNumber,
        diffFontFamily: diffFontFamilySelect.value,
        showOnlyMonospaceFonts: showOnlyMonospaceFontsInput.checked,
        showFontLigatures: showFontLigaturesInput.checked,
        showContextLines: showContextLinesInput.checked,
        openProjectsInNewWindow: openProjectsInNewWindowInput.checked,
        recentListSize: recentListSizeInput.valueAsNumber,
        keymap,
      });
    }

    const backButton = createIconButton("arrowLeft", "Back");
    const goBack = () => screenNavigator.show(previousScreen);
    backButton.addEventListener("click", goBack);

    const heading = document.createElement("h1");
    heading.textContent = "Settings";

    const settingsView = document.createElement("main");
    settingsView.className = "settings";
    settingsView.append(backButton, heading, form);
    listenForShortcuts(settingsView, () => keymap, new Map([["closeSettings", goBack]]));
    return settingsView;
  }
}

function createThemeSelect(selectedTheme: Theme): HTMLSelectElement {
  const select = document.createElement("select");
  for (const [theme, label] of Object.entries(THEME_LABELS)) {
    select.append(new Option(label, theme, false, theme === selectedTheme));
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
