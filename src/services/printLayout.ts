import {
  DPI,
  SHEET_HEIGHT_MM,
  SHEET_WIDTH_MM,
  mmToPixels,
  calculateStickerCount,
  STICKER_WIDTH_MM,
} from '../utils/dimensions'

export interface PrintLayoutSettings {
  stickerLengthMm: number
  sideMarginMm: number
  gapMm: number
}

export interface PrintLayout {
  canvas: HTMLCanvasElement
  stickerCount: number
}

export function createPrintLayout(
  sticker: HTMLCanvasElement,
  settings: PrintLayoutSettings,
): PrintLayout {
  const sheet = document.createElement('canvas')
  sheet.width = mmToPixels(SHEET_WIDTH_MM)
  sheet.height = mmToPixels(SHEET_HEIGHT_MM)
  const context = sheet.getContext('2d')
  if (!context) throw new Error('印刷プレビューを初期化できませんでした。')

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, sheet.width, sheet.height)

  const stickerCount = calculateStickerCount(
    SHEET_WIDTH_MM,
    STICKER_WIDTH_MM,
    settings.gapMm,
    settings.sideMarginMm,
  )
  const stickerWidth = mmToPixels(STICKER_WIDTH_MM)
  const gap = mmToPixels(settings.gapMm)
  const usedWidth = stickerCount * stickerWidth + Math.max(0, stickerCount - 1) * gap
  const xStart = Math.round((sheet.width - usedWidth) / 2)
  const y = Math.round((sheet.height - sticker.height) / 2)

  for (let index = 0; index < stickerCount; index += 1) {
    const x = xStart + index * (stickerWidth + gap)
    context.drawImage(sticker, x, y, stickerWidth, sticker.height)
    context.save()
    context.strokeStyle = '#52615b'
    context.lineWidth = Math.max(1, DPI / 300)
    context.setLineDash([6, 5])
    context.strokeRect(x + 0.5, y + 0.5, stickerWidth - 1, sticker.height - 1)
    context.setLineDash([3, 4])
    context.strokeStyle = '#d17f42'
    context.beginPath()
    context.moveTo(x, y + sticker.height / 2)
    context.lineTo(x + stickerWidth, y + sticker.height / 2)
    context.stroke()
    context.restore()
  }

  return { canvas: sheet, stickerCount }
}
