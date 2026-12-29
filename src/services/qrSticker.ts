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
): Promise<{ canvas: HTMLCanvasElement; qrModuleCount: number }> {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvasを初期化できませんでした。');

  // ベース背景: クリーンなホワイト
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);

  // トップバー（にじさんじ風トリコロールカラーアクセント: ネイビー、レッド、シアン）
  const barHeight = Math.max(8, Math.round(height * 0.035));
  context.fillStyle = '#142f68'; // ディープネイビー
  context.fillRect(0, 0, width, barHeight);

  const stripeHeight = Math.max(3, Math.round(height * 0.012));
  context.fillStyle = '#e63946'; // ビビッドレッド
  context.fillRect(0, barHeight, Math.round(width * 0.55), stripeHeight);
  context.fillStyle = '#00a8e8'; // シアンアクセント
  context.fillRect(
    Math.round(width * 0.55),
    barHeight,
    width - Math.round(width * 0.55),
    stripeHeight,
  );

  // 上部テキスト領域
  const topTextY = Math.round(height * 0.14);
  context.save();
  context.fillStyle = '#142f68';
  context.font = `bold ${Math.round(width * 0.11)}px "Inter", "Helvetica Neue", Arial, sans-serif`;
  context.textAlign = 'center';
  context.fillText('SCAN ME', width / 2, topTextY);

  // スタイリッシュなサブタイトルライン
  context.fillStyle = '#6b7280';
  context.font = `${Math.round(width * 0.055)}px "Inter", "Helvetica Neue", Arial, sans-serif`;
  context.fillText(
    'OFFICIAL LINK',
    width / 2,
    topTextY + Math.round(width * 0.09),
  );
  context.restore();

  // 中央 QRコードエリア
  const qrSize = Math.floor(width * 0.72);
  const qrX = Math.round((width - qrSize) / 2);
  const qrCenterY = Math.round(height * 0.52);
  const qrY = qrCenterY - Math.round(qrSize / 2);

  // QRコード枠装飾（コーナーブラケット幾何学デザイン）
  const pad = Math.round(width * 0.03);
  const cornerLen = Math.round(width * 0.08);
  const frameX = qrX - pad;
  const frameY = qrY - pad;
  const frameW = qrSize + pad * 2;
  const frameH = qrSize + pad * 2;

  context.save();
  context.strokeStyle = '#142f68';
  context.lineWidth = 2;
  // 左上
  context.beginPath();
  context.moveTo(frameX, frameY + cornerLen);
  context.lineTo(frameX, frameY);
  context.lineTo(frameX + cornerLen, frameY);
  context.stroke();
  // 右上
  context.beginPath();
  context.moveTo(frameX + frameW - cornerLen, frameY);
  context.lineTo(frameX + frameW, frameY);
  context.lineTo(frameX + frameW, frameY + cornerLen);
  context.stroke();
  // 左下
  context.beginPath();
  context.moveTo(frameX, frameY + frameH - cornerLen);
  context.lineTo(frameX, frameY + frameH);
  context.lineTo(frameX + cornerLen, frameY + frameH);
  context.stroke();
  // 右下
  context.beginPath();
  context.moveTo(frameX + frameW - cornerLen, frameY + frameH);
  context.lineTo(frameX + frameW, frameY + frameH);
  context.lineTo(frameX + frameW, frameY + frameH - cornerLen);
  context.stroke();
  context.restore();

  const qr = await createQrImage(url, qrSize);
  const qrModel = QRCode.create(url, { errorCorrectionLevel: 'M' });
  context.drawImage(qr, qrX, qrY, qrSize, qrSize);

  // 下部デコレーション（幾何学ダイアモンド & カラーライン）
  const bottomDecorationY = Math.round(height * 0.82);
  context.save();
  // 中央の小さなダイアモンドマーク
  const diamondSize = Math.round(width * 0.04);
  context.fillStyle = '#e63946';
  context.beginPath();
  context.moveTo(width / 2, bottomDecorationY - diamondSize);
  context.lineTo(width / 2 + diamondSize, bottomDecorationY);
  context.lineTo(width / 2, bottomDecorationY + diamondSize);
  context.lineTo(width / 2 - diamondSize, bottomDecorationY);
  context.closePath();
  context.fill();

  // 左右の細いライン
  context.strokeStyle = '#d1d5db';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(Math.round(width * 0.15), bottomDecorationY);
  context.lineTo(width / 2 - diamondSize * 2, bottomDecorationY);
  context.moveTo(width / 2 + diamondSize * 2, bottomDecorationY);
  context.lineTo(width - Math.round(width * 0.15), bottomDecorationY);
  context.stroke();

  // フッターテキスト（拾得時の連絡案内）
  context.fillStyle = '#142f68';
  context.font = `bold ${Math.round(width * 0.048)}px "Inter", "Helvetica Neue", "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif`;
  context.textAlign = 'center';
  context.fillText(
    'IF FOUND, PLEASE SCAN',
    width / 2,
    bottomDecorationY + Math.round(height * 0.058),
  );
  context.font = `500 ${Math.round(width * 0.042)}px "Inter", "Helvetica Neue", "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif`;
  context.fillStyle = '#4b5563';
  context.fillText(
    '拾得時はQRへご連絡ください',
    width / 2,
    bottomDecorationY + Math.round(height * 0.105),
  );
  context.restore();

  // 下部ボーダー（薄いスレート）
  context.fillStyle = '#142f68';
  context.fillRect(0, height - 3, width, 3);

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
      renderFaceInspired(url, width, halfHeight),
      renderFaceInspired(url, width, halfHeight),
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
