import { describe, expect, it } from 'vitest'
import {
  calculateStickerCount,
  mmToPixels,
  SHEET_HEIGHT_MM,
  SHEET_WIDTH_MM,
  STICKER_WIDTH_MM,
} from './dimensions'

describe('print dimensions', () => {
  it('converts L-size and sticker dimensions to 300 dpi pixels', () => {
    expect(mmToPixels(SHEET_WIDTH_MM)).toBe(1051)
    expect(mmToPixels(SHEET_HEIGHT_MM)).toBe(1500)
    expect(mmToPixels(STICKER_WIDTH_MM)).toBe(177)
    expect(mmToPixels(100)).toBe(1181)
  })

  it('fits five stickers with nominal margins and fewer with larger printer margins', () => {
    expect(calculateStickerCount(89, 15, 2, 3)).toBe(5)
    expect(calculateStickerCount(89, 15, 2, 10)).toBe(4)
    expect(calculateStickerCount(20, 15, 2, 4)).toBe(0)
  })
})
