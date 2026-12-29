import { describe, expect, it } from 'vitest'
import { withPngResolution } from './pngResolution'

describe('withPngResolution', () => {
  it('adds a 300 dpi pHYs chunk after IHDR', async () => {
    const pngHeader = new Uint8Array([
      137, 80, 78, 71, 13, 10, 26, 10,
      0, 0, 0, 13, 73, 72, 68, 82,
      0, 0, 0, 1, 0, 0, 0, 1,
      8, 6, 0, 0, 0, 0, 0, 0, 0,
    ])
    const result = await withPngResolution(new Blob([pngHeader]))
    const bytes = new Uint8Array(await result.arrayBuffer())

    expect(String.fromCharCode(...bytes.slice(37, 41))).toBe('pHYs')
    expect(bytes[41]).toBe(0)
    expect(bytes[42]).toBe(0)
    expect(bytes[43]).toBe(46)
    expect(bytes[44]).toBe(35)
    expect(bytes[49]).toBe(1)
  })
})
