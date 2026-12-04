import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Settings } from "../../common/reviewerApi";
import { DEFAULT_SETTINGS } from "../../common/settings/settings";

export class SettingsStore {
  constructor(private readonly filePath: string) {}

  async get(): Promise<Settings> {
    try {
      const savedSettings = JSON.parse(await readFile(this.filePath, "utf8"));
      const keymap = { ...DEFAULT_SETTINGS.keymap, ...savedSettings.keymap };
      return { ...DEFAULT_SETTINGS, ...savedSettings, keymap };
    } catch (error) {
      const isFirstRun = (error as NodeJS.ErrnoException).code === "ENOENT";
      if (isFirstRun) {
        return DEFAULT_SETTINGS;
      }
      throw error;
    }
  }

  async save(settings: Settings): Promise<void> {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(settings, null, 2));
  }
}
