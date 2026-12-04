export type MeasureText = (cssFontFamily: string, text: string) => number;

export const GENERIC_MONOSPACE = "monospace";

const NARROW_TEXT = "iiiiiiiiii";
const WIDE_TEXT = "WWWWWWWWWW";
const WIDTH_TOLERANCE_PX = 0.5;

export function toCssFontFamily(fontFamily: string): string {
  return fontFamily === GENERIC_MONOSPACE ? fontFamily : JSON.stringify(fontFamily);
}

export function isMonospacedFont(fontFamily: string, measureText: MeasureText): boolean {
  const cssFontFamily = toCssFontFamily(fontFamily);
  const narrowWidth = measureText(cssFontFamily, NARROW_TEXT);
  const wideWidth = measureText(cssFontFamily, WIDE_TEXT);
  return Math.abs(narrowWidth - wideWidth) < WIDTH_TOLERANCE_PX;
}
