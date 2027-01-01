import QRCode from 'qrcode';
import {
  DEFAULT_DPI,
  DEFAULT_STICKER_LENGTH_MM,
  type DpiOption,
  mmToPixels,
  STICKER_WIDTH_MM,
} from '../utils/dimensions';

export type DesignMode = 'inspired' | 'template';

export interface StickerSettings {
  lengthMm: number;
  mode?: DesignMode;
  dpi?: DpiOption;
  iconUrl?: string | null;
  iconSizePercent?: number;
  iconShape?: 'square' | 'circle';
  headingText?: string;
  headingFontSizePercent?: number;
  headingColor?: string;
}

export interface StickerArtwork {
  canvas: HTMLCanvasElement;
  topHalf: HTMLCanvasElement;
  bottomHalf: HTMLCanvasElement;
  qrModuleCount: number;
}

const TEMPLATE_URL = `${import.meta.env.BASE_URL}assets/sticker-template.png`;
let templatePromise: Promise<HTMLImageElement> | undefined;

function loadTemplate(): Promise<HTMLImageElement> {
  templatePromise ??= new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error('シールのデザイン画像を読み込めませんでした。'));
    image.src = TEMPLATE_URL;
  });
  return templatePromise;
}

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

async function createQrImage(
  url: string,
  size: number,
): Promise<HTMLImageElement> {
  const dataUrl = await QRCode.toDataURL(url, {
    errorCorrectionLevel: 'M',
    margin: 4,
    width: size,
    color: { dark: '#000000', light: '#ffffff' },
  });
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  return image;
}

async function loadIcon(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('アイコン画像を読み込めませんでした。'));
    image.src = url;
  });
}

function fitText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
): number {
  let fontSize = startSize;
  while (fontSize > minSize) {
    context.font = `700 ${fontSize}px "Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif`;
    if (context.measureText(text).width <= maxWidth) break;
    fontSize = Math.max(minSize, fontSize - 1);
  }
  return fontSize;
}

async function renderFaceFromTemplate(
  template: HTMLImageElement,
  url: string,
  width: number,
  height: number,
): Promise<{ canvas: HTMLCanvasElement; qrModuleCount: number }> {
  const source = { x: 207, y: 21, width: 610, height: 1495 };
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvasを初期化できませんでした。');

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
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
  );

  const scaleX = width / source.width;
  const scaleY = height / source.height;
  const qrSize = Math.floor(width * 0.72);
  const qrX = Math.round((width - qrSize) / 2);
  const qrCenterY = Math.round(785 * scaleY);
  const qrY = qrCenterY - Math.round(qrSize / 2);
  const qr = await createQrImage(url, qrSize);
  const qrModel = QRCode.create(url, { errorCorrectionLevel: 'M' });

  context.save();
  context.scale(scaleX, scaleY);
  context.fillStyle = '#ffffff';
  context.fillRect(73, 543, 485, 480);
  context.restore();
  context.drawImage(qr, qrX, qrY, qrSize, qrSize);

  return { canvas, qrModuleCount: qrModel.modules.size + 8 };
}

async function renderFaceInspired(
  url: string,
  width: number,
  height: number,
  iconUrl: string | null,
  iconSizePercent: number,
  iconShape: 'square' | 'circle',
  headingText: string,
  headingFontSizePercent: number,
  headingColor: string,
): Promise<{ canvas: HTMLCanvasElement; qrModuleCount: number }> {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvasを初期化できませんでした。');

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);

  context.save();
  context.beginPath();
  context.roundRect(0, 0, width, height, width * 0.2);
  context.clip();

  context.lineCap = 'round';
  context.lineWidth = width * 0.105;
  const stripe = (color: string, x1: number, y1: number, x2: number, y2: number) => {
    context.strokeStyle = color;
    context.beginPath();
    context.moveTo(x1 * width, y1 * height);
    context.lineTo(x2 * width, y2 * height);
    context.stroke();
  };
  stripe('#bee9fa', -0.18, 0.17, 0.45, -0.02);
  stripe('#82d0f6', -0.20, 0.12, 0.28, -0.02);
  stripe('#d2effd', -0.15, 0.22, 0.58, 0.00);
  stripe('#f7cde5', 0.83, 0.13, 1.08, 0.05);
  stripe('#d5c4ef', 0.94, 0.16, 1.15, 0.09);
  stripe('#bee9fa', -0.12, 1.01, 0.26, 0.90);
  stripe('#82d0f6', 0.00, 1.04, 0.38, 0.93);
  stripe('#f391b7', 0.68, 1.03, 1.09, 0.90);
  stripe('#b7a0e0', 0.82, 1.04, 1.15, 0.94);

  const iconSize = Math.round(width * (iconSizePercent / 100));
  const iconY = Math.round(height * 0.135 - iconSize / 2);
  if (iconUrl) {
    const icon = await loadIcon(iconUrl);
    const sourceRatio = icon.naturalWidth / icon.naturalHeight;
    const sourceIsWide = sourceRatio >= 1;
    let sourceWidth = icon.naturalWidth;
    let sourceHeight = icon.naturalHeight;
    let sourceX = 0;
    let sourceY = 0;
    if (sourceIsWide) {
      sourceWidth = icon.naturalHeight;
      sourceX = (icon.naturalWidth - sourceWidth) / 2;
    } else {
      sourceHeight = icon.naturalWidth;
      sourceY = (icon.naturalHeight - sourceHeight) / 2;
    }

    const iconX = width / 2 - iconSize / 2;
    context.save();
    context.beginPath();
    if (iconShape === 'circle') {
      context.arc(
        width / 2,
        iconY + iconSize / 2,
        iconSize / 2,
        0,
        Math.PI * 2,
      );
    } else {
      context.rect(iconX, iconY, iconSize, iconSize);
    }
    context.clip();
    context.drawImage(
      icon,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      iconX,
      iconY,
      iconSize,
      iconSize,
    );
    context.restore();
  }

  const headingLines = headingText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  context.save();
  context.fillStyle = headingColor;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const headingTop = height * 0.25;
  const headingHeight = height * 0.09;
  const headingLineHeight = headingHeight / Math.max(headingLines.length, 1);
  headingLines.forEach((line, index) => {
    const fontScale = headingFontSizePercent / 100;
    const startSize = Math.min(width * 0.18, headingLineHeight * 0.85 / 1.4) * fontScale;
    const fontSize = fitText(
      context,
      line,
      width * 0.86,
      startSize,
      1,
    );
    context.font = `700 ${fontSize}px "Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif`;
    context.fillText(line, width / 2, headingTop + (index + 0.5) * headingLineHeight, width * 0.86);
  });
  context.restore();

  const frameX = width * 0.08;
  const frameY = height * 0.355;
  const frameW = width * 0.84;
  const frameH = height * 0.34;
  const qrSize = Math.floor(Math.min(width * 0.70, frameH - width * 0.10));
  const qrX = Math.round((width - qrSize) / 2);
  const qrY = Math.round(frameY + (frameH - qrSize) / 2);

  context.save();
  context.strokeStyle = '#142f68';
  context.lineWidth = Math.max(2, width * 0.018);
  context.beginPath();
  context.roundRect(
    frameX,
    frameY,
    frameW,
    frameH,
    Math.round(width * 0.035),
  );
  context.stroke();
  context.restore();

  const qr = await createQrImage(url, qrSize);
  const qrModel = QRCode.create(url, { errorCorrectionLevel: 'M' });
  context.drawImage(qr, qrX, qrY, qrSize, qrSize);

  const bannerY = Math.round(height * 0.72);
  const bannerH = Math.round(height * 0.17);
  const bannerX = Math.round(width * 0.07);
  const bannerW = width - bannerX * 2;
  context.save();
  context.fillStyle = '#142f68';
  context.beginPath();
  context.roundRect(bannerX, bannerY, bannerW, bannerH, Math.round(width * 0.055));
  context.fill();
  context.fillStyle = '#ffffff';
  context.font = `700 ${Math.round(width * 0.105)}px "Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(
    '拾得された方は',
    width / 2,
    bannerY + bannerH * 0.34,
    bannerW * 0.9,
  );
  const highlighted = 'ご連絡';
  const suffix = 'ください';
  const textWidth = context.measureText(highlighted + suffix).width;
  const textScale = Math.min(1, (bannerW * 0.9) / textWidth);
  context.save();
  context.translate(width / 2, bannerY + bannerH * 0.69);
  context.scale(textScale, 1);
  context.textAlign = 'left';
  context.fillStyle = '#ffd500';
  context.fillText(highlighted, -textWidth / 2, 0);
  context.fillStyle = '#ffffff';
  context.fillText(suffix, -textWidth / 2 + context.measureText(highlighted).width, 0);
  context.restore();
  context.restore();

  context.strokeStyle = '#142f68';
  context.lineWidth = width * 0.012;
  context.lineCap = 'round';
  const ornamentY = height * 0.915;
  context.beginPath();
  context.moveTo(width * 0.18, ornamentY);
  context.lineTo(width * 0.43, ornamentY);
  context.moveTo(width * 0.57, ornamentY);
  context.lineTo(width * 0.82, ornamentY);
  context.stroke();
  context.fillStyle = '#142f68';
  context.beginPath();
  context.moveTo(width * 0.5, ornamentY - width * 0.04);
  context.lineTo(width * 0.53, ornamentY);
  context.lineTo(width * 0.5, ornamentY + width * 0.04);
  context.lineTo(width * 0.47, ornamentY);
  context.closePath();
  context.fill();
  context.restore();

  context.strokeStyle = '#a3a3a3';
  context.lineWidth = Math.max(1, width * 0.003);
  context.beginPath();
  context.roundRect(context.lineWidth / 2, context.lineWidth / 2, width - context.lineWidth, height - context.lineWidth, width * 0.2);
  context.stroke();

  return { canvas, qrModuleCount: qrModel.modules.size + 8 };
}

export async function composeSticker(
  url: string,
  settings: StickerSettings = {
    lengthMm: DEFAULT_STICKER_LENGTH_MM,
    mode: 'inspired',
    dpi: DEFAULT_DPI,
  },
): Promise<StickerArtwork> {
  const mode = settings.mode ?? 'inspired';
  const dpi = settings.dpi ?? DEFAULT_DPI;
  const iconUrl = settings.iconUrl ?? null;
  const iconSizePercent = settings.iconSizePercent ?? 34;
  const iconShape = settings.iconShape ?? 'square';
  const headingText = settings.headingText?.trim() ?? '持ち主\nSNS\nアカウント';
  const headingFontSizePercent = settings.headingFontSizePercent ?? 100;
  const headingColor = settings.headingColor ?? '#26344d';
  const width = mmToPixels(STICKER_WIDTH_MM, dpi);
  const height = mmToPixels(settings.lengthMm, dpi);
  const halfHeight = Math.floor(height / 2);

  let top: { canvas: HTMLCanvasElement; qrModuleCount: number };
  let bottom: { canvas: HTMLCanvasElement; qrModuleCount: number };

  if (mode === 'template') {
    const template = await loadTemplate();
    [top, bottom] = await Promise.all([
      renderFaceFromTemplate(template, url, width, halfHeight),
      renderFaceFromTemplate(template, url, width, halfHeight),
    ]);
  } else {
    [top, bottom] = await Promise.all([
      renderFaceInspired(
        url,
        width,
        halfHeight,
        iconUrl,
        iconSizePercent,
        iconShape,
        headingText,
        headingFontSizePercent,
        headingColor,
      ),
      renderFaceInspired(
        url,
        width,
        halfHeight,
        iconUrl,
        iconSizePercent,
        iconShape,
        headingText,
        headingFontSizePercent,
        headingColor,
      ),
    ]);
  }
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvasを初期化できませんでした。');

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(top.canvas, 0, 0);
  context.save();
  context.translate(width, height);
  context.rotate(Math.PI);
  context.drawImage(bottom.canvas, 0, 0);
  context.restore();

  context.save();
  context.setLineDash([6, 5]);
  context.strokeStyle = 'rgba(20, 47, 104, 0.72)';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(0, halfHeight + 0.5);
  context.lineTo(width, halfHeight + 0.5);
  context.stroke();
  context.restore();

  return {
    canvas,
    topHalf: top.canvas,
    bottomHalf: bottom.canvas,
    qrModuleCount: top.qrModuleCount,
  };
}
