/**
 * Generates every icon variant the app declares, from the single source image.
 *
 * Run with: node scripts/generate-icons.mjs
 *
 * This exists because public/icons/ previously held eight byte-identical copies
 * of logo.jpg renamed to .png at eight different declared sizes, all marked
 * "purpose": "maskable any" — which meant Android cropped 20% into a full-bleed
 * logo and Chrome's installability check saw a type/payload mismatch.
 *
 * "any" icons are full bleed. "maskable" icons inset the logo to 60% so it
 * survives the 80% safe-zone crop, on the brand background (#6C50E9, the sRGB
 * value of --primary: oklch(0.55 0.22 285)).
 */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const SRC = 'public/logo.jpg';
const BRAND = '#6C50E9';
const SIZES = [72, 96, 128, 144, 152, 192, 384, 512];

await mkdir('public/icons', { recursive: true });

for (const size of SIZES) {
  await sharp(SRC)
    .resize(size, size, { fit: 'cover' })
    .png({ compressionLevel: 9 })
    .toFile(`public/icons/icon-${size}.png`);
}

for (const size of [192, 512]) {
  const inner = Math.round(size * 0.6);
  const pad = Math.round((size - inner) / 2);
  await sharp(SRC)
    .resize(inner, inner, { fit: 'cover' })
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: BRAND })
    .png({ compressionLevel: 9 })
    .toFile(`public/icons/maskable-${size}.png`);
}

await sharp(SRC).resize(180, 180).png({ compressionLevel: 9 })
  .toFile('public/icons/apple-touch-icon.png');
await sharp(SRC).resize(32, 32).png({ compressionLevel: 9 })
  .toFile('public/favicon-32.png');

// Open Graph wants 1200x630. A square logo renders as a small thumbnail in
// Slack, iMessage and Twitter regardless of what the meta tag claims.
await sharp(SRC)
  .resize(1200, 630, { fit: 'contain', background: '#0A0A0F' })
  .jpeg({ quality: 88 })
  .toFile('public/og-image.jpg');

console.log('Generated', SIZES.length + 6, 'assets from', SRC);
