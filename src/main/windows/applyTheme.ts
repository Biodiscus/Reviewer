import { nativeTheme } from "electron";
import type { Settings } from "../../common/reviewerApi";

export function applyTheme(settings: Settings): void {
  nativeTheme.themeSource = settings.theme;
}
