import type { PrintLayout } from '../services/printLayout';
import type { StickerArtwork } from '../services/qrSticker';
import {
  type DpiOption,
  mmToPixels,
  SHEET_HEIGHT_MM,
  SHEET_WIDTH_MM,
} from '../utils/dimensions';

interface PrintSectionProps {
  dpi: DpiOption;
  layout: PrintLayout | null;
  artwork: StickerArtwork | null;
  canExport: boolean;
  exportCanvas: (canvas: HTMLCanvasElement, filename: string) => Promise<void>;
}

export function PrintSection({
  dpi,
  layout,
  artwork,
  canExport,
  exportCanvas,
}: PrintSectionProps) {
  return (
    <section className="print-section" aria-labelledby="print-heading">
      <div className="section-heading">
        <span className="step-number">03</span>
        <div>
          <p className="eyebrow">PRINT LAYOUT</p>
          <h2 id="print-heading">L判シートを作成</h2>
        </div>
      </div>

      <div className="print-content">
        <div className="sheet-preview-wrap">
          <div className="sheet-label">L SIZE · 89 × 127 mm</div>
          {layout ? (
            <img
              className="sheet-preview"
              src={layout.canvas.toDataURL('image/png')}
              alt={`L判シートにシールを${layout.stickerCount}枚配置したプレビュー`}
            />
          ) : (
            <div className="sheet-placeholder" role="status">
              シートを準備しています…
            </div>
          )}
        </div>
        <div className="print-details">
          <p className="eyebrow">READY TO DOWNLOAD</p>
          <h3>
            シールを
            <br />
            かたちにしよう。
          </h3>
          <p>
            {dpi}
            dpi・原寸サイズのPNGを出力します。印刷時は「実際のサイズ」または「100%」を選択してください。
          </p>
          <div className="print-facts">
            <div>
              <span>配置枚数</span>
              <strong>{layout?.stickerCount ?? '—'} 枚</strong>
            </div>
            <div>
              <span>画像サイズ</span>
              <strong>
                {mmToPixels(SHEET_WIDTH_MM, dpi)} ×{' '}
                {mmToPixels(SHEET_HEIGHT_MM, dpi)} px
              </strong>
            </div>
            <div>
              <span>カット線 / 折り線</span>
              <strong>表示あり</strong>
            </div>
          </div>
          {layout && layout.stickerCount < 5 && (
            <p className="layout-warning" role="status">
              指定した余白に合わせて{layout.stickerCount}枚に調整しました。
            </p>
          )}
          <div className="download-actions">
            <button
              className="button-primary"
              disabled={!canExport || !layout}
              onClick={() =>
                layout &&
                void exportCanvas(layout.canvas, 'qr-sticker-l-size.png')
              }
            >
              <span>↓</span> L判シートをPNG保存
            </button>
            <button
              className="button-secondary"
              disabled={!canExport || !artwork}
              onClick={() =>
                artwork && void exportCanvas(artwork.canvas, 'qr-sticker.png')
              }
            >
              シール単体を保存
            </button>
          </div>
        </div>
      </div>
      <p className="print-footnote">
        ※
        15mm幅にQRコードを配置するため、URLの長さによって読み取りやすさが異なります。少部数で印刷し、読み取りを確認してからご利用ください。
      </p>
    </section>
  );
}
