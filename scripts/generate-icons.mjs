// One-off icon generator: renders the brand SVG to all PWA icon sizes.
// Run: node scripts/generate-icons.mjs
import sharp from 'sharp';
import { mkdirSync } from 'fs';

const svg = (padding = 0) => Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#123f38"/>
  <g transform="translate(${padding * 256}, ${padding * 256}) scale(${1 - padding})">
    <path d="M150 410 C150 300 362 310 362 200" fill="none" stroke="#c87c31" stroke-width="64" stroke-linecap="round"/>
    <path d="M150 410 C150 300 362 310 362 200" fill="none" stroke="#fffdf7" stroke-width="10" stroke-linecap="round" stroke-dasharray="2 52"/>
    <circle cx="150" cy="410" r="42" fill="#e9b66b"/>
    <circle cx="362" cy="148" r="58" fill="#e9b66b"/>
    <circle cx="362" cy="148" r="26" fill="#123f38"/>
  </g>
</svg>`);

mkdirSync('public', { recursive: true });

await sharp(svg()).resize(192, 192).png().toFile('public/icon-192.png');
await sharp(svg()).resize(512, 512).png().toFile('public/icon-512.png');
// Maskable: content pulled into the inner safe zone so Android can crop to circle
await sharp(svg(0.18)).resize(512, 512).png().toFile('public/icon-maskable-512.png');
await sharp(svg()).resize(180, 180).png().toFile('app/apple-icon.png');
await sharp(svg()).resize(64, 64).png().toFile('app/icon.png');

console.log('icons generated');
