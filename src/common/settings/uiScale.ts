export const UI_SCALE_PERCENT_RANGE = { min: 50, max: 200 };
export const DEFAULT_UI_SCALE_PERCENT = 100;
export const UI_SCALE_STEP_PERCENT = 10;

export function clampUiScalePercent(percent: number): number {
  return Math.min(UI_SCALE_PERCENT_RANGE.max, Math.max(UI_SCALE_PERCENT_RANGE.min, percent));
}
