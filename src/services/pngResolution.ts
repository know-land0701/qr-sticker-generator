const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10]

function writeUint32(bytes: Uint8Array, offset: number, value: number): void {
  bytes[offset] = (value >>> 24) & 0xff
  bytes[offset + 1] = (value >>> 16) & 0xff
  bytes[offset + 2] = (value >>> 8) & 0xff
  bytes[offset + 3] = value & 0xff
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function makePhysChunk(dpi: number): Uint8Array {
  const chunk = new Uint8Array(21)
  writeUint32(chunk, 0, 9)
  chunk.set([112, 72, 89, 115], 4)
  const pixelsPerMeter = Math.round(dpi / 0.0254)
  writeUint32(chunk, 8, pixelsPerMeter)
  writeUint32(chunk, 12, pixelsPerMeter)
  chunk[16] = 1
  writeUint32(chunk, 17, crc32(chunk.subarray(4, 17)))
  return chunk
}

export async function withPngResolution(blob: Blob, dpi = 300): Promise<Blob> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  if (!PNG_SIGNATURE.every((value, index) => bytes[index] === value)) {
    throw new Error('PNGとして読み込めない画像です。')
  }

  const ihdrEnd = 8 + 4 + 4 + 13 + 4
  const chunk = makePhysChunk(dpi)
  const output = new Uint8Array(bytes.length + chunk.length)
  output.set(bytes.subarray(0, ihdrEnd), 0)
  output.set(chunk, ihdrEnd)
  output.set(bytes.subarray(ihdrEnd), ihdrEnd + chunk.length)
  return new Blob([output], { type: 'image/png' })
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('PNG画像を書き出せませんでした。'))
    }, 'image/png')
  })
}
