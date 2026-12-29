# QR Sticker Generator — Implementation Plan

## 1. Project scope

Build a React + TypeScript + Vite static web app that generates foldable QR stickers and exports print-ready PNG files.

Confirmed requirements:

- Sticker width: 15 mm, fixed
- Expanded sticker length: 90–100 mm
- Half length: 45–50 mm
- Fold: mountain fold at the center
- Surface order: identical design on both halves
- QR codes: same URL on both halves
- Lower half: 180-degree rotation for correct upright display after folding
- Sheet: L-size, 89 × 127 mm
- Default arrangement: five stickers across
- Sticker spacing: 2 mm
- Default side margins: 3 mm
- Output: PNG at 300 dpi
- Deployment: GitHub Pages through GitHub Actions

## 2. Implementation phases

### Phase 1: Repository and template prerequisites

1. Use the user-supplied design image in `public/assets/sticker-template.png`.
2. Confirm any brand/artwork permissions needed for the intended distribution.
3. Confirm GitHub Pages availability for this private repository.

The app crops the supplied sticker, clears its embedded QR area, replaces it with a locally generated QR code, and duplicates the design on both faces.

### Phase 2: Vite application setup

1. Scaffold Vite with React and TypeScript.
2. Configure the repository-relative Vite `base` path.
3. Add a GitHub Actions workflow that builds and deploys the `dist` directory.
4. Configure GitHub Pages to use GitHub Actions.

Target structure:

```text
src/
├── components/
│   ├── UrlInput.tsx
│   ├── StickerSettings.tsx
│   ├── StickerPreview.tsx
│   ├── FoldPreview.tsx
│   └── PrintPreview.tsx
├── services/
│   ├── qrGenerator.ts
│   ├── imageComposer.ts
│   └── printLayout.ts
├── utils/
│   ├── dimension.ts
│   └── validation.ts
├── types/
│   └── sticker.ts
├── App.tsx
└── main.tsx
```

### Phase 3: URL validation and QR generation

1. Accept HTTP and HTTPS URLs.
2. Reject malformed, empty, and unsupported URLs.
3. Generate a QR code locally with the Canvas or SVG API.
4. Use error correction level M by default.
5. Preserve at least a four-module quiet zone.
6. Regenerate automatically when URL or settings change.
7. Display a clear error for invalid input or generation failure.

No URL or QR payload should be sent to an external service.

### Phase 4: Sticker composition

1. Load the top and bottom template assets.
2. Render the design into two half-height canvases.
3. Add the same QR data and a white quiet-zone background to both halves.
4. Render the lower half in 180-degree rotation.
5. Join the halves along the center fold line.
6. Scale exactly to 15 mm × the selected 90–100 mm height.
7. Support unfolded and folded previews.

The 180-degree lower-half operation must be applied to the printable artwork, not merely to a preview transform, so the exported result reflects the fold correctly.

### Phase 5: Print layout

1. Represent the L-size sheet as 89 × 127 mm.
2. Convert all dimensions through one millimeters-to-pixels function.
3. Use 300 dpi for exports.
4. Render approximately 1051 × 1500 px for the sheet.
5. Use the formula `5 × 15 mm + 4 × 2 mm + 2 × 3 mm = 89 mm`.
6. Allow left/right margin adjustment.
7. Calculate the maximum sticker count from printable width.
8. Render cut guides around each sticker.
9. Render the central fold line for each sticker.

The initial target is five stickers horizontally. It must decrease to the maximum count supported by configured printable margins if the printer cannot use the full nominal width.

### Phase 6: PNG export

1. Export one individual sticker as a transparent or white-backed PNG.
2. Export the complete L-size sheet as a white-backed PNG.
3. Use exact Canvas dimensions based on 300 dpi and physical dimensions.
4. Add PNG `pHYs` resolution metadata where supported or with a byte-level chunk writer.
5. Download using `Canvas.toBlob()`.
6. Prevent export while the URL or QR generation is invalid.

### Phase 7: Validation and release

1. Test HTTP/HTTPS URL acceptance and malformed URL rejection.
2. Verify that both surfaces encode the exact same URL.
3. Verify 15 mm output width and 90–100 mm output height.
4. Verify 300 dpi pixel dimensions and physical metadata.
5. Verify lower-half 180-degree orientation.
6. Verify cut and fold guides.
7. Print at 100%/actual size.
8. Scan both folded surfaces using multiple phones or QR readers.
9. Verify the GitHub Pages deployment URL.

## 3. Acceptance criteria

| ID | Requirement | Expected result |
| --- | --- | --- |
| T-01 | URL input | HTTP/HTTPS URL is accepted |
| T-02 | QR generation | Generated code resolves to the entered URL |
| T-03 | QR duplication | Both surfaces contain the same QR payload |
| T-04 | Design | Approved template colors and decoration are preserved |
| T-05 | Fold | Both surfaces display upright after folding |
| T-06 | Width | Exported sticker width is 15 mm |
| T-07 | Length | Exported sticker length is 90–100 mm |
| T-08 | L-size layout | Five stickers fit by default |
| T-09 | Cut guides | Sticker edges are visible |
| T-10 | Fold guides | Center fold lines are visible |
| T-11 | Resolution | PNG exports represent 300 dpi |
| T-12 | Physical dimensions | Actual-size printing matches the selected dimensions |
| T-13 | QR readability | Both surfaces scan after physical printing and folding |
| T-14 | Deployment | Application works from GitHub Pages |

## 4. Physical print notes

- Printer scaling must be disabled; use actual-size or 100% printing.
- Verify the physical QR module size before printing a full sheet.
- The long-narrow format requires readable QR modules within the 15 mm width.
- Shorter URLs are preferred.
- Printer margins can vary; margins must remain configurable.
- A physical fold and scan test is mandatory before release.

## 5. First implementation work

Implemented in the initial app milestone:

1. Bootstrap the Vite app and Pages workflow.
2. Add dimension conversion utilities, URL validation, and local QR generation.
3. Add artwork composition, the 180-degree lower half, and unfolded/folded previews.
4. Add L-size sheet layout, configurable side margins, cut/fold guides, and PNG downloads with 300 dpi metadata.

Remaining release checks:

1. Enable GitHub Pages with GitHub Actions as the source.
2. Verify the hosted site after a successful deployment.
3. Print at actual size and scan both folded faces to confirm real-world readability.
