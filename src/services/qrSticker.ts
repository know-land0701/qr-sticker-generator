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

async function loadIcon(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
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
    fontSize -= 2;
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

  // ベース背景
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);

  // 角から差し込むトリコロールの斜め帯
  context.save();
  context.beginPath();
  context.rect(0, 0, width, height);
  context.clip();
  context.lineCap = 'square';
  const stripeGap = Math.round(width * 0.035);
  const stripeWidth = Math.round(width * 0.045);
  context.translate(-width * 0.12, 0);
  context.rotate((-8 * Math.PI) / 180);
  context.translate(width * 0.12, 0);
  const leftStripes = ['#67b9ed', '#dbeafa', '#ffffff', '#f6d4ed', '#ee87b9'];
  leftStripes.forEach((color, index) => {
    context.fillStyle = color;
    context.fillRect(
      -width * 0.16 + index * (stripeWidth + stripeGap),
      -height * 0.12,
      stripeWidth,
      height * 0.28,
    );
  });
  context.restore();

  // 右上の薄いアクセント帯
  context.save();
  context.translate(width, 0);
  context.rotate((42 * Math.PI) / 180);
  ['#ee92c3', '#b4a0de', '#6ab8ed'].forEach((color, index) => {
    context.fillStyle = color;
    context.fillRect(
      -width * 0.03,
      width * (0.03 + index * 0.09),
      width * 0.10,
      Math.round(width * 0.035),
    );
  });
  context.restore();

  // 上部アイコンと本文
  const iconSize = Math.round(width * (iconSizePercent / 100));
  const iconY = Math.round(height * 0.075);
  if (iconUrl) {
    const icon = await loadIcon(iconUrl);
    if (icon) {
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
  }

  const headingLines = headingText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 3);
  context.save();
  context.fillStyle = headingColor;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const headingStartY = Math.round(height * 0.31);
  const headingLineHeight = Math.round(width * 0.085);
  headingLines.forEach((line, index) => {
    const fontScale = headingFontSizePercent / 100;
    const fontSize = fitText(
      context,
      line,
      width * 0.82,
      Math.round(width * 0.078 * fontScale),
      Math.round(width * 0.052 * fontScale),
    );
    context.font = `700 ${fontSize}px "Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif`;
    context.fillText(line, width / 2, headingStartY + index * headingLineHeight);
  });
  context.restore();

  // 中央QRコードエリア
  const qrSize = Math.floor(width * 0.68);
  const qrX = Math.round((width - qrSize) / 2);
  const qrCenterY = Math.round(height * (headingLines.length > 1 ? 0.61 : 0.57));
  const qrY = qrCenterY - Math.round(qrSize / 2);

  // 太めネイビーの角丸QRフレーム
  const pad = Math.round(width * 0.03);
  const frameX = qrX - pad;
  const frameY = qrY - pad;
  const frameW = qrSize + pad * 2;
  const frameH = qrSize + pad * 2;
  context.save();
  context.strokeStyle = '#142f68';
  context.lineWidth = Math.max(3, Math.round(width * 0.012));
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

  // 下部案内バナー
  const bannerY = Math.round(height * 0.86);
  const bannerH = Math.round(height * 0.11);
  const bannerX = Math.round(width * 0.07);
  const bannerW = width - bannerX * 2;
  context.save();
  context.fillStyle = '#142f68';
  context.beginPath();
  context.roundRect(bannerX, bannerY, bannerW, bannerH, Math.round(width * 0.055));
  context.fill();
  context.fillStyle = '#ffffff';
  context.font = `700 ${Math.round(width * 0.058)}px "Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(
    '拾得された方は',
    width / 2,
    bannerY + bannerH * 0.38,
  );
  context.fillStyle = '#ffd500';
  context.fillText(
    'ご連絡ください',
    width / 2,
    bannerY + bannerH * 0.72,
  );
  context.restore();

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
  const headingText = settings.headingText?.trim() || '持ち主\nSNS\nアカウント';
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
