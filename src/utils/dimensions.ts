export type DpiOption = 300 | 600 | 800;
export const DEFAULT_DPI: DpiOption = 300;
export const DPI_OPTIONS: readonly DpiOption[] = [300, 600, 800] as const;
export const DPI = 300;
export const MM_PER_INCH = 25.4;
export const SHEET_WIDTH_MM = 89;
export const SHEET_HEIGHT_MM = 127;
export const STICKER_WIDTH_MM = 15;
export const DEFAULT_STICKER_LENGTH_MM = 100;

export function mmToPixels(mm: number, dpi: number = DEFAULT_DPI): number {
  return Math.round((mm * dpi) / MM_PER_INCH);
}

export function calculateStickerCount(
  sheetWidthMm: number,
  stickerWidthMm: number,
  gapMm: number,
  sideMarginMm: number,
): number {
  const usableWidth = sheetWidthMm - sideMarginMm * 2;
  if (usableWidth < stickerWidthMm) return 0;
  return Math.floor((usableWidth + gapMm) / (stickerWidthMm + gapMm));
}
