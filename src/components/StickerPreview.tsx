import type { DesignMode, StickerArtwork } from '../services/qrSticker';

interface StickerPreviewProps {
  urlError: string | null;
  mode: DesignMode;
  agreedDisclaimer: boolean;
  artwork: StickerArtwork | null;
}

export function StickerPreview({
  urlError,
  mode,
  agreedDisclaimer,
  artwork,
}: StickerPreviewProps) {
  return (
    <section className="panel preview-panel" aria-labelledby="preview-heading">
      <div className="section-heading">
        <span className="step-number">02</span>
        <div>
          <p className="eyebrow">LIVE PREVIEW</p>
          <h2 id="preview-heading">仕上がりを確認</h2>
        </div>
      </div>

      <div className="preview-stage">
        {urlError ? (
          <div className="preview-placeholder" role="status">
            URLを修正してください。
          </div>
        ) : mode === 'template' && !agreedDisclaimer ? (
          <div className="preview-placeholder" role="status">
            同意チェックを入れるとプレビューが表示されます。
          </div>
        ) : artwork ? (
          <img
            className="sticker-preview"
            src={artwork.canvas.toDataURL('image/png')}
            alt="展開したシール。中央に折り線があり上下に同じQRコードがあります。"
          />
        ) : (
          <div className="preview-placeholder" role="status">
            QRコードを準備しています…
          </div>
        )}
        <div className="fold-marker">
          <span /> MOUNTAIN FOLD <span />
        </div>
      </div>

      <div className="face-previews">
        <div className="face-preview">
          <span className="face-label">FOLDED · FRONT</span>
          {artwork && (
            <img
              src={artwork.topHalf.toDataURL('image/png')}
              alt="折りたたみ後の表面"
            />
          )}
        </div>
        <div className="face-preview">
          <span className="face-label">FOLDED · BACK</span>
          {artwork && (
            <img
              className="reverse-face"
              src={artwork.bottomHalf.toDataURL('image/png')}
              alt="折りたたみ後の裏面"
            />
          )}
        </div>
      </div>
      <p className="preview-caption">
        展開図の下半分は180°回転して配置されます。
      </p>
    </section>
  );
}
