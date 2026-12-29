import {
  DEFAULT_DPI,
  type DpiOption,
  SHEET_HEIGHT_MM,
  SHEET_WIDTH_MM,
  mmToPixels,
  calculateStickerCount,
  STICKER_WIDTH_MM,
} from '../utils/dimensions';

export interface PrintLayoutSettings {
  stickerLengthMm: number;
  sideMarginMm: number;
  gapMm: number;
  dpi?: DpiOption;
}

export interface PrintLayout {
  canvas: HTMLCanvasElement;
  stickerCount: number;
}

export function createPrintLayout(
  sticker: HTMLCanvasElement,
  settings: PrintLayoutSettings,
): PrintLayout {
  const dpi = settings.dpi ?? DEFAULT_DPI;
  const sheet = document.createElement('canvas');
  sheet.width = mmToPixels(SHEET_WIDTH_MM, dpi);
  sheet.height = mmToPixels(SHEET_HEIGHT_MM, dpi);
  const context = sheet.getContext('2d');
  if (!context) throw new Error('印刷プレビューを初期化できませんでした。');

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, sheet.width, sheet.height);

  const stickerCount = calculateStickerCount(
    SHEET_WIDTH_MM,
    STICKER_WIDTH_MM,
    settings.gapMm,
    settings.sideMarginMm,
  );
  const stickerWidth = mmToPixels(STICKER_WIDTH_MM, dpi);
  const gap = mmToPixels(settings.gapMm, dpi);
  const usedWidth =
    stickerCount * stickerWidth + Math.max(0, stickerCount - 1) * gap;
  const xStart = Math.round((sheet.width - usedWidth) / 2);
  const y = Math.round((sheet.height - sticker.height) / 2);

  for (let index = 0; index < stickerCount; index += 1) {
    const x = xStart + index * (stickerWidth + gap);
    context.drawImage(sticker, x, y, stickerWidth, sticker.height);
    context.save();
    context.strokeStyle = '#52615b';
    context.lineWidth = Math.max(1, Math.round(dpi / 300));
    context.setLineDash([
      Math.round(6 * (dpi / 300)),
      Math.round(5 * (dpi / 300)),
    ]);
    context.strokeRect(x + 0.5, y + 0.5, stickerWidth - 1, sticker.height - 1);
    context.setLineDash([
      Math.round(3 * (dpi / 300)),
      Math.round(4 * (dpi / 300)),
    ]);
    context.strokeStyle = '#d17f42';
    context.beginPath();
    context.moveTo(x, y + sticker.height / 2);
    context.lineTo(x + stickerWidth, y + sticker.height / 2);
    context.stroke();
    context.restore();
  }

  return { canvas: sheet, stickerCount };
}
