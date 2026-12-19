import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');

const MARK_PATHS = `
  <path d="M 4 5.8 C 4 4.8 4.8 4 5.8 4 H 7.2 C 8.2 4 9 4.8 9 5.8 V 12.2 L 7.6 13.7 C 6.8 14.5 6.8 17.5 7.6 18.3 L 9 19.8 V 26.2 C 9 27.2 8.2 28 7.2 28 H 5.8 C 4.8 28 4 27.2 4 26.2 Z" fill="#f7fafc"/>
  <g transform="translate(14.8 15.8) rotate(-45)">
    <path d="M 2.6 -1.5 C 2.6 -1.85 2.9 -2.1 3.3 -2.1 H 11.4 V -4.5 C 11.4 -5.1 12.1 -5.4 12.6 -5.0 L 16.4 -0.6 C 16.8 -0.25 16.8 0.25 16.4 0.6 L 12.6 5.0 C 12.1 5.4 11.4 5.1 11.4 4.5 V 2.1 H 3.3 C 2.9 2.1 2.6 1.85 2.6 1.5 Z" fill="#a3f5e6"/>
  </g>
  <g transform="translate(14.8 16.2) rotate(45)">
    <path d="M 16.4 -1.5 C 16.4 -1.85 16.1 -2.1 15.7 -2.1 H 7.6 V -4.5 C 7.6 -5.1 6.9 -5.4 6.4 -5.0 L 2.3 -0.6 C 1.9 -0.25 1.9 0.25 2.3 0.6 L 6.4 5.0 C 6.9 5.4 7.6 5.1 7.6 4.5 V 2.1 H 15.7 C 16.1 2.1 16.4 1.85 16.4 1.5 Z" fill="#f7fafc"/>
  </g>
  <rect x="9.5" y="13.9" width="4.2" height="4.2" rx="0.45" fill="#dbff00"/>
  <rect x="9.5" y="13.9" width="4.2" height="4.2" rx="0.45" transform="rotate(45 11.6 16)" fill="#dbff00"/>
`;

const WORDMARK_PATHS = `
  <path d="M 1.5 6.4 C 1.5 5.4 2.3 4.6 3.3 4.6 H 4.7 C 5.7 4.6 6.5 5.4 6.5 6.4 V 18.5 L 15.6 12.1 C 16.2 11.7 16.9 11.5 17.6 11.5 H 21.6 C 22.3 11.5 22.6 12.4 22 12.8 L 13.4 19.6 L 22.6 27.6 C 23.2 28.1 22.8 29 22 29 H 17.4 C 16.7 29 16 28.7 15.5 28.2 L 8.5 21.5 L 6.5 23 V 27.2 C 6.5 28.2 5.7 29 4.7 29 H 3.3 C 2.3 29 1.5 28.2 1.5 27.2 Z" fill="#f7fafc"/>
  <path d="M 25.8 13.3 C 25.8 12.3 26.6 11.5 27.6 11.5 H 28.9 C 29.8 11.5 30.6 12.2 30.6 13.1 V 14.8 C 32.1 12.4 34.8 11.3 37.9 11.3 H 39.8 C 40.7 11.3 41.5 12 41.5 13 V 14.4 C 41.5 15.3 40.8 16 39.9 16 H 37.7 C 33.4 16 30.7 18.1 30.7 22.3 V 27.2 C 30.7 28.2 29.9 29 28.9 29 H 27.6 C 26.6 29 25.8 28.2 25.8 27.2 Z" fill="#f7fafc"/>
  <rect x="44.8" y="11.5" width="4.9" height="17.5" rx="1.7" fill="#f7fafc"/>
  <circle cx="47.25" cy="6.8" r="2.85" fill="#dbff00"/>
  <rect x="55.2" y="4.6" width="5" height="24.4" rx="1.7" fill="#dbff00"/>
`;

const ARABIC_PATHS = `
  <path d="M 50.5 6.8 L 38.2 11.4 L 46.2 16.4 V 21.8 H 32.8 C 32.8 25.8 29.4 28.4 24.4 28.4" stroke="#a3f5e6" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <path d="M 32.8 18.2 V 21.8" stroke="#a3f5e6" stroke-width="4.2" stroke-linecap="round" fill="none"/>
  <path d="M 19.6 15.4 C 17 14.2 14.4 15.2 14.4 17.5 C 14.4 19.6 19.8 20.6 19.8 23.8 C 19.8 27 16.8 28.8 11.4 28.8 C 6.6 28.8 4.2 26.2 4.2 22.6" stroke="#a3f5e6" stroke-width="4.1" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <circle cx="9.6" cy="32.2" r="1.9" fill="#dbff00"/>
  <circle cx="15" cy="32.2" r="1.9" fill="#dbff00"/>
`;

function buildSquareIconSvg(size, fullBleed = false) {
  const pad = fullBleed ? 0.17 : 0.08;
  const inner = size * (1 - pad * 2);
  const scale = inner / 32;
  const offset = size * pad;
  const radius = fullBleed ? 0 : Math.round(size * 0.22);

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="g" cx="28%" cy="22%" r="85%">
        <stop offset="0%" stop-color="#102c40"/>
        <stop offset="100%" stop-color="#071520"/>
      </radialGradient>
    </defs>
    <rect width="${size}" height="${size}" rx="${radius}" fill="url(#g)"/>
    ${
      fullBleed
        ? ''
        : `<rect x="${size * 0.025}" y="${size * 0.025}" width="${size * 0.95}" height="${size * 0.95}" rx="${Math.max(4, radius - size * 0.02)}" stroke="#a3f5e6" stroke-opacity="0.22" stroke-width="${Math.max(1, size * 0.03)}"/>`
    }
    <g transform="translate(${offset.toFixed(2)} ${offset.toFixed(2)}) scale(${scale.toFixed(4)})">
      ${MARK_PATHS}
    </g>
  </svg>`;
}

function buildOgImageSvg() {
  return `<svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#071520"/>
        <stop offset="55%" stop-color="#0a2434"/>
        <stop offset="100%" stop-color="#05302e"/>
      </linearGradient>
      <radialGradient id="glow" cx="78%" cy="24%" r="55%">
        <stop offset="0%" stop-color="#33c2ad" stop-opacity="0.26"/>
        <stop offset="100%" stop-color="#071520" stop-opacity="0"/>
      </radialGradient>
      <pattern id="zellige" width="64" height="64" patternUnits="userSpaceOnUse">
        <rect x="20" y="20" width="24" height="24" stroke="#a3f5e6" stroke-opacity="0.06" stroke-width="1"/>
        <rect x="20" y="20" width="24" height="24" transform="rotate(45 32 32)" stroke="#a3f5e6" stroke-opacity="0.06" stroke-width="1"/>
        <circle cx="32" cy="32" r="3" fill="#dbff00" fill-opacity="0.06"/>
      </pattern>
    </defs>

    <rect width="1200" height="630" fill="url(#bg)"/>
    <rect width="1200" height="630" fill="url(#glow)"/>
    <rect width="1200" height="630" fill="url(#zellige)"/>

    <!-- Subtle top frame hairline -->
    <rect x="44" y="44" width="1112" height="542" rx="28" stroke="#a3f5e6" stroke-opacity="0.18" stroke-width="1.5"/>

    <!-- Top-right 4-city badge pills rendered cleanly -->
    <rect x="860" y="84" width="244" height="40" rx="12" fill="#102c40" stroke="#a3f5e6" stroke-opacity="0.28"/>
    <text x="982" y="109" text-anchor="middle" fill="#a3f5e6" font-family="DejaVu Sans, sans-serif" font-size="16" font-weight="700" letter-spacing="2">MAROC · MAD (DH)</text>

    <!-- Main Logo Lockup (Mark + kril + كري) -->
    <g transform="translate(96 150) scale(3.5)">
      ${MARK_PATHS}
    </g>
    <g transform="translate(238 148) scale(3.4)">
      ${WORDMARK_PATHS}
    </g>
    <line x1="490" y1="168" x2="490" y2="244" stroke="#f7fafc" stroke-opacity="0.24" stroke-width="2"/>
    <g transform="translate(520 152) scale(3.1)">
      ${ARABIC_PATHS}
    </g>

    <!-- Tagline pill & headline -->
    <rect x="96" y="318" width="320" height="54" rx="14" fill="#dbff00"/>
    <text x="256" y="353" text-anchor="middle" fill="#102c40" font-family="DejaVu Sans, sans-serif" font-size="27" font-weight="800">Mat Chrich, KriL!</text>

    <text x="96" y="434" fill="#f7fafc" font-family="DejaVu Sans, sans-serif" font-size="36" font-weight="700">Location de matériel entre particuliers au Maroc</text>
    <text x="96" y="484" fill="#a3f5e6" font-family="DejaVu Sans, sans-serif" font-size="22" font-weight="500">Photo · Bricolage · Électronique · Camping · Événementiel</text>

    <!-- Footer accent bar -->
    <line x1="96" y1="536" x2="1104" y2="536" stroke="#f7fafc" stroke-opacity="0.14" stroke-width="1"/>
    <text x="96" y="564" fill="#f7fafc" fill-opacity="0.65" font-family="DejaVu Sans, sans-serif" font-size="16" font-weight="600">Casablanca · Rabat · Tanger · Marrakech · 40+ villes</text>
    <text x="1104" y="564" text-anchor="end" fill="#dbff00" font-family="DejaVu Sans, sans-serif" font-size="16" font-weight="700">kril.ma</text>
  </svg>`;
}

async function generate() {
  await fs.mkdir(PUBLIC_DIR, { recursive: true });

  const faviconSvgPath = path.join(PUBLIC_DIR, 'favicon.svg');
  const faviconSvg = await fs.readFile(faviconSvgPath);

  await sharp(faviconSvg, { density: 384 })
    .resize(32, 32)
    .png()
    .toFile(path.join(PUBLIC_DIR, 'favicon-32.png'));

  await sharp(Buffer.from(buildSquareIconSvg(180, true)))
    .png()
    .toFile(path.join(PUBLIC_DIR, 'apple-touch-icon.png'));

  await sharp(Buffer.from(buildSquareIconSvg(192, false)))
    .png()
    .toFile(path.join(PUBLIC_DIR, 'icon-192.png'));

  await sharp(Buffer.from(buildSquareIconSvg(512, false)))
    .png()
    .toFile(path.join(PUBLIC_DIR, 'icon-512.png'));

  await sharp(Buffer.from(buildSquareIconSvg(512, true)))
    .png()
    .toFile(path.join(PUBLIC_DIR, 'icon-maskable-512.png'));

  await sharp(Buffer.from(buildOgImageSvg()))
    .png()
    .toFile(path.join(PUBLIC_DIR, 'og-image.png'));

  console.log(
    'Generated brand PNG assets in public/: favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png, icon-maskable-512.png, og-image.png'
  );
}

generate().catch((err) => {
  console.error(err);
  process.exit(1);
});
