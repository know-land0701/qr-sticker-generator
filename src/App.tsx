import { useEffect, useMemo, useState } from 'react';
import { PrintSection } from './components/PrintSection';
import { StickerPreview } from './components/StickerPreview';
import {
  composeSticker,
  type DesignMode,
  type StickerArtwork,
} from './services/qrSticker';
import { createPrintLayout } from './services/printLayout';
import { canvasToPngBlob, withPngResolution } from './services/pngResolution';
import {
  DEFAULT_DPI,
  DEFAULT_STICKER_LENGTH_MM,
  type DpiOption,
  DPI_OPTIONS,
  STICKER_WIDTH_MM,
} from './utils/dimensions';
import { validateHttpUrl } from './utils/validation';

const GAP_MM = 2;

function download(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [url, setUrl] = useState('');
  const [urlTouched, setUrlTouched] = useState(false);
  const [lengthMm, setLengthMm] = useState(DEFAULT_STICKER_LENGTH_MM);
  const [sideMarginMm, setSideMarginMm] = useState(3);
  const [mode, setMode] = useState<DesignMode>('inspired');
  const [headingText, setHeadingText] = useState('持ち主\nSNS\nアカウント');
  const [iconUrl, setIconUrl] = useState<string | null>(null);
  const [iconName, setIconName] = useState('');
  const [iconSizePercent, setIconSizePercent] = useState(34);
  const [iconShape, setIconShape] = useState<'square' | 'circle'>('square');
  const [headingFontSizePercent, setHeadingFontSizePercent] = useState(100);
  const [headingColor, setHeadingColor] = useState('#26344d');
  const [agreedDisclaimer, setAgreedDisclaimer] = useState(false);
  const [dpi, setDpi] = useState<DpiOption>(DEFAULT_DPI);
  const [artwork, setArtwork] = useState<StickerArtwork | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const urlError = validateHttpUrl(url);
  const visibleUrlError = urlTouched ? urlError : null;

  useEffect(() => {
    if (urlError) {
      setArtwork(null);
      setGenerationError(null);
      return;
    }

    if (mode === 'template' && !agreedDisclaimer) {
      setArtwork(null);
      setGenerationError(null);
      return;
    }

    let cancelled = false;
    setGenerationError(null);
    setArtwork(null);
    const timeout = window.setTimeout(() => {
      composeSticker(url.trim(), {
        lengthMm,
        mode,
        dpi,
        iconUrl,
        iconSizePercent,
        iconShape,
        headingText,
        headingFontSizePercent,
        headingColor,
      })
        .then((result) => {
          if (!cancelled) setArtwork(result);
        })
        .catch((error: unknown) => {
          if (!cancelled) {
            setArtwork(null);
            setGenerationError(
              error instanceof Error
                ? error.message
                : 'QRコードを生成できませんでした。',
            );
          }
        });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [
    url,
    lengthMm,
    mode,
    agreedDisclaimer,
    dpi,
    iconUrl,
    iconSizePercent,
    iconShape,
    headingText,
    headingFontSizePercent,
    headingColor,
    urlError,
  ]);

  const layout = useMemo(() => {
    if (!artwork) return null;
    return createPrintLayout(artwork.canvas, {
      stickerLengthMm: lengthMm,
      sideMarginMm,
      gapMm: GAP_MM,
      dpi,
    });
  }, [artwork, lengthMm, sideMarginMm, dpi]);

  const qrWarning = artwork
    ? artwork.qrModuleCount > 35
      ? 'URLが長いためQRの細線が小さくなっています。短縮URLを使い、印刷後の読み取りを確認してください。'
      : null
    : null;

  async function exportCanvas(
    canvas: HTMLCanvasElement,
    filename: string,
  ): Promise<void> {
    setIsExporting(true);
    try {
      const png = await canvasToPngBlob(canvas);
      const dpiPng = await withPngResolution(png, dpi);
      download(dpiPng, filename);
    } catch (error) {
      setGenerationError(
        error instanceof Error ? error.message : 'PNGを書き出せませんでした。',
      );
    } finally {
      setIsExporting(false);
    }
  }

  const canExport = Boolean(artwork && layout && !urlError && !isExporting);

  return (
    <main className="app-shell">
      <header className="site-header">
        <a
          className="brand"
          href="#top"
          aria-label="QR Sticker Generator ホーム"
        >
          <span className="brand-mark" aria-hidden="true">
            QR
          </span>
          <span>
            STICKER
            <br />
            STUDIO
          </span>
        </a>
        <span className="header-note">DESIGNED FOR REAL-WORLD PRINT</span>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">
            <span /> FOLD · SCAN · SHARE
          </p>
          <h1>
            Make your
            <br />
            <em>link</em> tangible.
          </h1>
          <p className="hero-description">
            URLを入力するだけで、折りたたみQRシールと
            <br className="desktop-break" />
            L判印刷用データをブラウザー内で作成します。
          </p>
        </div>
        <div className="hero-stamp" aria-hidden="true">
          <span className="stamp-orbit">PRINT AT 100%</span>
          <span className="stamp-star">✳</span>
          <span className="stamp-bottom">SCAN BOTH SIDES</span>
        </div>
      </section>

      <div className="workspace">
        <section
          className="panel settings-panel"
          aria-labelledby="settings-heading"
        >
          <div className="section-heading">
            <span className="step-number">01</span>
            <div>
              <p className="eyebrow">YOUR STICKER</p>
              <h2 id="settings-heading">内容を設定</h2>
            </div>
          </div>

          <div className="mode-selector">
            <label className="field-label">デザインタイプ</label>
            <div className="mode-tabs">
              <button
                type="button"
                className={`mode-tab ${mode === 'inspired' ? 'is-active' : ''}`}
                onClick={() => setMode('inspired')}
              >
                おとしもの連絡先
              </button>
              <button
                type="button"
                className={`mode-tab ${mode === 'template' ? 'is-active' : ''}`}
                onClick={() => setMode('template')}
              >
                ファン制作（自己責任）
              </button>
            </div>

            {mode === 'template' && (
              <div className="disclaimer-card" role="alert">
                <div className="disclaimer-title">
                  <span aria-hidden="true">⚠️</span>
                  <span>利用上の自己責任に関する同意事項</span>
                </div>
                <p className="disclaimer-body">
                  このモードは公式テンプレート画像を用いたファンメイド用です。公式（ANYCOLOR株式会社等）とは一切関係ありません。商用利用・無断転載・公の場での大量配布を禁止し、私的利用の範囲内かつ自己責任でご利用いただくことに同意の上でご使用ください。
                </p>
                <label className="disclaimer-agree">
                  <input
                    type="checkbox"
                    checked={agreedDisclaimer}
                    onChange={(e) => setAgreedDisclaimer(e.target.checked)}
                  />
                  <span>上記に同意して生成する（自己責任）</span>
                </label>
              </div>
            )}

            {mode === 'inspired' && (
              <div className="custom-design-fields">
                <label className="field-label" htmlFor="heading-input">
                  表示文言
                </label>
                <textarea
                  id="heading-input"
                  className="heading-input"
                  value={headingText}
                  onChange={(event) => setHeadingText(event.target.value)}
                  rows={3}
                  maxLength={30}
                  placeholder={'持ち主\nSNS\nアカウント'}
                />
                <div className="heading-options">
                  <label className="heading-font-control" htmlFor="heading-font-size">
                    <span>フォントサイズ <strong>{headingFontSizePercent}%</strong></span>
                    <input
                      id="heading-font-size"
                      type="range"
                      min="60"
                      max="140"
                      step="5"
                      value={headingFontSizePercent}
                      onChange={(event) =>
                        setHeadingFontSizePercent(Number(event.target.value))
                      }
                    />
                  </label>
                  <label className="heading-color-control" htmlFor="heading-color">
                    <span>文字色</span>
                    <input
                      id="heading-color"
                      type="color"
                      value={headingColor}
                      onChange={(event) => setHeadingColor(event.target.value)}
                    />
                  </label>
                </div>

                <label className="field-label icon-upload-label" htmlFor="icon-input">
                  アイコン画像
                </label>
                <div className="icon-upload-row">
                  <div className="icon-upload-preview" aria-hidden="true">
                    {iconUrl ? (
                      <img
                        className={`shape-${iconShape}`}
                        src={iconUrl}
                        alt=""
                      />
                    ) : (
                      <span>＋</span>
                    )}
                  </div>
                  <label className="icon-upload-button" htmlFor="icon-input">
                    {iconName || '画像を選択'}
                  </label>
                  <input
                    id="icon-input"
                    className="visually-hidden"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (!file.type.startsWith('image/')) {
                        setGenerationError('画像ファイルを選択してください。');
                        return;
                      }
                      setIconName(file.name);
                      const reader = new FileReader();
                      reader.onload = () => {
                        setIconUrl(typeof reader.result === 'string' ? reader.result : null);
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                  {iconUrl && (
                    <button
                      type="button"
                      className="icon-clear-button"
                      onClick={() => {
                        setIconUrl(null);
                        setIconName('');
                      }}
                    >
                      削除
                    </button>
                  )}
                </div>
                {iconUrl && (
                  <div className="icon-options">
                    <div className="icon-shape-control">
                      <span>切り抜き</span>
                      <div className="icon-shape-tabs" aria-label="アイコンの切り抜き形">
                        <button
                          type="button"
                          className={iconShape === 'square' ? 'is-active' : ''}
                          onClick={() => setIconShape('square')}
                        >
                          四角
                        </button>
                        <button
                          type="button"
                          className={iconShape === 'circle' ? 'is-active' : ''}
                          onClick={() => setIconShape('circle')}
                        >
                          丸
                        </button>
                      </div>
                    </div>
                    <label className="icon-size-control" htmlFor="icon-size-input">
                      <span>アイコンサイズ <strong>{iconSizePercent}%</strong></span>
                      <input
                        id="icon-size-input"
                        type="range"
                        min="20"
                        max="60"
                        step="1"
                        value={iconSizePercent}
                        onChange={(event) =>
                          setIconSizePercent(Number(event.target.value))
                        }
                      />
                    </label>
                  </div>
                )}
              </div>
            )}
          </div>

          <label className="field-label" htmlFor="url-input">
            QRコードにするURL
          </label>
          <div className={`url-field ${visibleUrlError ? 'has-error' : ''}`}>
            <span aria-hidden="true">↗</span>
            <input
              id="url-input"
              type="url"
              value={url}
              onChange={(event) => {
                setUrl(event.target.value);
                setUrlTouched(true);
              }}
              placeholder="https://example.com"
              aria-describedby={visibleUrlError ? 'url-error' : 'url-help'}
              aria-invalid={Boolean(visibleUrlError)}
            />
          </div>
          {visibleUrlError ? (
            <p className="field-error" id="url-error" role="alert">
              {visibleUrlError}
            </p>
          ) : (
            <p className="field-help" id="url-help">
              QRコードは端末内で生成され、外部へ送信されません。
            </p>
          )}

          <label className="field-label length-label" htmlFor="length-input">
            シールの全長 <strong>{lengthMm} mm</strong>
          </label>
          <input
            id="length-input"
            className="length-slider"
            type="range"
            min="90"
            max="100"
            step="1"
            value={lengthMm}
            onChange={(event) => setLengthMm(Number(event.target.value))}
          />
          <div className="range-labels">
            <span>90 mm</span>
            <span>中央で山折り</span>
            <span>100 mm</span>
          </div>

          <label className="margin-control" htmlFor="margin-input">
            <span>プリンターの左右余白</span>
            <span>
              <input
                id="margin-input"
                type="number"
                min="0"
                max="30"
                step="1"
                value={sideMarginMm}
                onChange={(event) => {
                  const margin = Number(event.target.value);
                  if (Number.isFinite(margin) && margin >= 0 && margin <= 30) {
                    setSideMarginMm(margin);
                  }
                }}
              />
              mm
            </span>
          </label>

          <div className="dpi-control">
            <label className="field-label">解像度（DPI）</label>
            <div className="dpi-tabs">
              {DPI_OPTIONS.map((val) => (
                <button
                  key={val}
                  type="button"
                  className={`dpi-tab ${dpi === val ? 'is-active' : ''}`}
                  onClick={() => setDpi(val)}
                >
                  <strong>{val} DPI</strong>
                  <span>
                    {val === 300
                      ? '標準'
                      : val === 600
                        ? 'コンビニ最適'
                        : '高精細'}
                  </span>
                </button>
              ))}
            </div>
            <p className="dpi-note">
              ※ コンビニ印刷機（ローソン・ファミマ等）のシール紙出力は実効600
              dpiが上限目安です。
            </p>
          </div>

          <div className="spec-strip">
            <div>
              <span>WIDTH</span>
              <strong>{STICKER_WIDTH_MM} mm</strong>
            </div>
            <div>
              <span>FOLD</span>
              <strong>{lengthMm / 2} mm</strong>
            </div>
            <div>
              <span>RESOLUTION</span>
              <strong>{dpi} dpi</strong>
            </div>
          </div>

          {qrWarning && (
            <p className="warning-note" role="status">
              {qrWarning}
            </p>
          )}
          {generationError && (
            <p className="field-error" role="alert">
              {generationError}
            </p>
          )}
        </section>

        <StickerPreview
          urlError={visibleUrlError}
          mode={mode}
          agreedDisclaimer={agreedDisclaimer}
          artwork={artwork}
        />
      </div>

      <PrintSection
        dpi={dpi}
        layout={layout}
        artwork={artwork}
        canExport={canExport}
        exportCanvas={exportCanvas}
      />

      <footer className="site-footer">
        <div className="footer-meta">
          <span>QR STICKER STUDIO</span>
          <span>LOCAL GENERATION · NO DATA UPLOAD</span>
        </div>
        <p className="trademark-notice">
          ※「QRコード」は株式会社デンソーウェーブの登録商標です。
        </p>
      </footer>
    </main>
  );
}
