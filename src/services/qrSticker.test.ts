import { afterEach, describe, expect, it, vi } from 'vitest';
import { composeSticker } from './qrSticker';

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,qr'),
    create: vi.fn().mockReturnValue({ modules: { size: 21 } }),
  },
}));

class FakeImage {
  naturalWidth = 100;
  naturalHeight = 100;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private source = '';

  set src(value: string) {
    this.source = value;
    if (value === 'icon') queueMicrotask(() => this.onload?.());
    if (value === 'invalid') queueMicrotask(() => this.onerror?.());
  }

  get src() {
    return this.source;
  }

  decode() {
    return Promise.resolve();
  }
}

function createContext() {
  return {
    font: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    lineCap: '',
    textAlign: '',
    textBaseline: '',
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    roundRect: vi.fn(),
    rect: vi.fn(),
    arc: vi.fn(),
    clip: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    setLineDash: vi.fn(),
    drawImage: vi.fn((_image: FakeImage, ..._coordinates: number[]) => {}),
    fillText: vi.fn((_text: string, _x: number, _y: number, _maxWidth?: number) => {}),
    measureText: vi.fn((text: string) => ({ width: text.length * 10 })),
  };
}

function mockCanvas() {
  const contexts: ReturnType<typeof createContext>[] = [];
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('document', {
    createElement: () => {
      const context = createContext();
      contexts.push(context);
      return { width: 0, height: 0, getContext: () => context };
    },
  });
  return contexts;
}

afterEach(() => vi.unstubAllGlobals());

describe('inspired sticker layout', () => {
  it.each([90, 100])('keeps a maximum-size icon and text above the QR at %s mm', async (lengthMm) => {
    const contexts = mockCanvas();
    const artwork = await composeSticker('https://example.com', {
      lengthMm,
      iconUrl: 'icon',
      iconSizePercent: 60,
      headingText: '持ち主\nSNS\nアカウント',
      headingFontSizePercent: 140,
    });
    const context = contexts[0];
    const icon = context.drawImage.mock.calls.find(([image]) => image.src === 'icon');
    const qr = context.drawImage.mock.calls.find(([image]) => image.src.includes('base64,qr'));
    const heading = context.fillText.mock.calls.filter(([text]) =>
      ['持ち主', 'SNS', 'アカウント'].includes(text),
    );

    expect(icon).toBeDefined();
    expect(qr).toBeDefined();
    expect(heading).toHaveLength(3);
    const iconBottom = icon![6] + icon![8];
    expect(iconBottom).toBeLessThan(heading[0][2]);
    expect(heading[2][2]).toBeLessThan(qr![2]);
    expect(qr![2] + qr![4]).toBeLessThan(artwork.topHalf.height * 0.72);
  });

  it('renders every nonempty heading line', async () => {
    const contexts = mockCanvas();
    await composeSticker('https://example.com', {
      lengthMm: 100,
      headingText: '一行目\n二行目\n三行目\n四行目',
    });
    const drawnText = contexts[0].fillText.mock.calls.map(([text]) => text);
    expect(drawnText).toContain('四行目');
  });

  it('does not substitute default text when the heading is cleared', async () => {
    const contexts = mockCanvas();
    await composeSticker('https://example.com', { lengthMm: 100, headingText: '' });
    const drawnText = contexts[0].fillText.mock.calls.map(([text]) => text);
    expect(drawnText).not.toContain('持ち主');
    expect(drawnText).not.toContain('SNS');
    expect(drawnText).toContain('拾得された方は');
  });

  it('reports an icon that cannot be loaded', async () => {
    mockCanvas();
    await expect(composeSticker('https://example.com', {
      lengthMm: 100,
      iconUrl: 'invalid',
    })).rejects.toThrow('アイコン画像を読み込めませんでした。');
  });
});
