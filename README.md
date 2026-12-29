# QR Sticker Generator

A browser-based tool for making foldable 15 mm-wide QR stickers and print-ready L-size sheets.

## Features

- HTTP/HTTPS URL validation and local QR generation
- Identical QR codes on both faces, with error correction level M and a four-module quiet zone
- User-supplied sticker artwork with its original QR region replaced by the generated code
- 15 mm fixed width and adjustable 90–100 mm total length
- 180-degree lower-face orientation for upright artwork after a center mountain fold
- Unfolded, folded-face, and L-size sheet previews
- Adjustable side margins and automatic sticker count
- Individual and sheet PNG downloads with 300 dpi `pHYs` metadata
- No URL or QR payload is sent to a server

## Print layout

The default L-size sheet is 89 × 127 mm and targets five stickers across:

- Sticker: 15 × 90–100 mm
- Gap: 2 mm
- Default side margin: 3 mm
- 300 dpi sheet output: 1051 × 1500 px

The sticker count is reduced automatically as side margins increase. Print PNGs at 100% / actual size.

## Development

Requires Node.js 22.12 or newer.

```bash
npm ci
npm run dev
npm test
npm run build
npm run preview
```

## Design asset

`public/assets/sticker-template.png` is the base design supplied for this project. The current composition crops the sticker from that image, clears its embedded QR area, and adds the newly generated QR code. The same template is used on both fold halves; the lower half is rotated for printing.

## Deployment

The GitHub Actions workflow in `.github/workflows/deploy.yml` builds and deploys `main` to GitHub Pages. The expected project URL is:

`https://sonoharakenta.github.io/qr-sticker-generator/`

The repository's Pages source must be set to **GitHub Actions**. Pages availability and access settings for a private source repository depend on the GitHub plan. The published Pages website is public unless private Pages access is supported and enabled for the account.
