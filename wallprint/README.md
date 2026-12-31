# WallPrint
Run: open `index.html` in a current Chrome, Edge, Firefox or Safari. No install or server.
Test: `node --test test.js` (Node 18+).

- `core.js`: page layout, coordinate mapping, JPEG/PNG parsing, PDF writer.
- `index.html`: interface, crop, room previews.
- `room.webp`: default room preview background.

Image handling: 8-bit gray/RGB JPEGs and opaque non-interlaced gray/RGB PNGs are embedded without re-encoding.
Other images are decoded by the browser to 8-bit RGB(A) and stored with lossless Flate. That step can reduce
16-bit depth to 8-bit, round colours in semi-transparent pixels and apply colour conversion.
Embedded ICC profiles are not carried into the PDF, so wide-gamut colours may shift.

Import rules: JPG, PNG, WebP, AVIF and HEIC/HEIF only, checked by extension and by file signature. Limits: 200 MB, 150 megapixels,
30,000 px per side (`LIMITS` in `core.js`). Previews are downscaled to 2048 px; the PDF uses the original file.
These checks run in the browser. If files are ever uploaded to a server, the server must check them again.

Donations: set `upiId` (and optionally `link`) at the top of `donate.js`. `qrcode.js` is qrcode-generator 1.4.4 (MIT, Kazuhiko Arase).

HEIC: `libheif.js` is libheif-js 1.23.7 (LGPL-3.0, see `libheif.LICENSE.txt`). Upload it with the other files.

Not included: React/TypeScript/Vite, Web Workers, free-angle rotation, manual theme switch, saved projects.
