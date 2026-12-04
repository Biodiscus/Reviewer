import type { TitleBarColors } from "../reviewerApi";

const SOLID_COLOR_PATTERN = /^rgb\(\d{1,3}, \d{1,3}, \d{1,3}\)$/;

export function validateTitleBarColors(candidate: unknown): TitleBarColors {
  const { color, symbolColor } = candidate as Partial<TitleBarColors>;
  for (const value of [color, symbolColor]) {
    if (typeof value !== "string" || !SOLID_COLOR_PATTERN.test(value)) {
      throw new Error(`Invalid title bar colour: ${value}`);
    }
  }
  return { color: color!, symbolColor: symbolColor! };
}
