import QRCode from 'qrcode'
import {
  DEFAULT_STICKER_LENGTH_MM,
  mmToPixels,
  STICKER_WIDTH_MM,
} from '../utils/dimensions'

export interface StickerSettings {
  lengthMm: number
}

export interface StickerArtwork {
  canvas: HTMLCanvasElement
  topHalf: HTMLCanvasElement
  bottomHalf: HTMLCanvasElement
  qrModuleCount: number
}

const TEMPLATE_URL = `${import.meta.env.BASE_URL}assets/sticker-template.png`
let templatePromise: Promise<HTMLImageElement> | undefined

function loadTemplate(): Promise<HTMLImageElement> {
  templatePromise ??= new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('シールのデザイン画像を読み込めませんでした。'))
    image.src = TEMPLATE_URL
  })
  return templatePromise
}

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

async function createQrImage(url: string, size: number): Promise<HTMLImageElement> {
  const dataUrl = await QRCode.toDataURL(url, {
    errorCorrectionLevel: 'M',
    margin: 4,
    width: size,
    color: { dark: '#000000', light: '#ffffff' },
  })
  const image = new Image()
  image.src = dataUrl
  await image.decode()
  return image
}

async function renderFace(
  template: HTMLImageElement,
  url: string,
  width: number,
  height: number,
): Promise<{ canvas: HTMLCanvasElement; qrModuleCount: number }> {
  const source = { x: 207, y: 21, width: 610, height: 1495 }
  const canvas = createCanvas(width, height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvasを初期化できませんでした。')

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  context.drawImage(
    template,
    source.x,
    source.y,
    source.width,
    source.height,
    0,
    0,
    width,
    height,
  )

  const scaleX = width / source.width
  const scaleY = height / source.height
  const qrSize = Math.floor(width * 0.72)
  const qrX = Math.round((width - qrSize) / 2)
  const qrCenterY = Math.round(785 * scaleY)
  const qrY = qrCenterY - Math.round(qrSize / 2)
  const qr = await createQrImage(url, qrSize)
  const qrModel = QRCode.create(url, { errorCorrectionLevel: 'M' })

  context.save()
  context.scale(scaleX, scaleY)
  context.fillStyle = '#ffffff'
  context.fillRect(73, 543, 485, 480)
  context.restore()
  context.drawImage(qr, qrX, qrY, qrSize, qrSize)

  return { canvas, qrModuleCount: qrModel.modules.size + 8 }
}

export async function composeSticker(
  url: string,
  settings: StickerSettings = { lengthMm: DEFAULT_STICKER_LENGTH_MM },
): Promise<StickerArtwork> {
  const width = mmToPixels(STICKER_WIDTH_MM)
  const height = mmToPixels(settings.lengthMm)
  const halfHeight = Math.floor(height / 2)
  const template = await loadTemplate()
  const [top, bottom] = await Promise.all([
    renderFace(template, url, width, halfHeight),
    renderFace(template, url, width, halfHeight),
  ])
  const canvas = createCanvas(width, height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvasを初期化できませんでした。')

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  context.drawImage(top.canvas, 0, 0)
  context.save()
  context.translate(width, height)
  context.rotate(Math.PI)
  context.drawImage(bottom.canvas, 0, 0)
  context.restore()

  context.save()
  context.setLineDash([6, 5])
  context.strokeStyle = 'rgba(20, 47, 104, 0.72)'
  context.lineWidth = 1
  context.beginPath()
  context.moveTo(0, halfHeight + 0.5)
  context.lineTo(width, halfHeight + 0.5)
  context.stroke()
  context.restore()

  return {
    canvas,
    topHalf: top.canvas,
    bottomHalf: bottom.canvas,
    qrModuleCount: top.qrModuleCount,
  }
}
