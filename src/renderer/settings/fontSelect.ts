import { GENERIC_MONOSPACE } from "../../common/settings/fontFamily.js";

export async function listInstalledFontFamilies(): Promise<string[]> {
  const installedFonts = await window.queryLocalFonts();
  const fontFamilies = new Set(installedFonts.map((installedFont) => installedFont.family));
  return [...fontFamilies].sort();
}

export function showFontOptions(select: HTMLSelectElement, fontFamilies: string[], selectedFontFamily: string): void {
  const optionFamilies = [GENERIC_MONOSPACE, ...fontFamilies];
  // Keep the chosen font visible even when it is filtered out or no longer installed.
  if (!optionFamilies.includes(selectedFontFamily)) {
    optionFamilies.push(selectedFontFamily);
  }
  select.replaceChildren(
    ...optionFamilies.map((fontFamily) => new Option(fontFamily, fontFamily, false, fontFamily === selectedFontFamily)),
  );
}
