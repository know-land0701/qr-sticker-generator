# QR Sticker Generator

QR Sticker Generator is a browser-based tool for generating foldable 15 mm-wide stickers with QR codes on both halves and arranging them for L-size printing.

## Features

- HTTP/HTTPS URL validation
- Client-side QR code generation
- 15 mm wide stickers
- 90–100 mm total sticker length
- 45–50 mm per fold half
- Two identical QR code surfaces
- 180-degree orientation adjustment for the lower half
- L-size sheet layout at 89 × 127 mm
- 300 dpi individual and sheet PNG exports
- Unfolded and folded previews

## Technology

- React
- TypeScript
- Vite
- Canvas API
- `qrcode`
- GitHub Actions
- GitHub Pages

## Planned layout

The default print layout targets five stickers across an L-size sheet:

- Sticker width: 15 mm
- Sticker spacing: 2 mm
- Side margin: 3 mm
- Sheet width: 89 mm
- 300 dpi sheet size: approximately 1051 × 1500 px

The app automatically reduces the count when the configured printable width cannot accommodate five stickers.

## Development

```bash
npm install
npm run dev
npm run build
npm run preview
```

Implementation will remain fully client-side. URLs are used only to generate QR codes locally and are not sent to an external QR API.

## Status

The repository is in the initial setup and planning stage. The app implementation and rights-cleared template artwork have not yet been added.
