const MEASURING_FONT_SIZE_PX = 100;

const canvasContext = document.createElement("canvas").getContext("2d")!;

export function measureTextWidth(cssFontFamily: string, text: string): number {
  canvasContext.font = `${MEASURING_FONT_SIZE_PX}px ${cssFontFamily}`;
  return canvasContext.measureText(text).width;
}
