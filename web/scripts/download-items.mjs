import { mkdir, writeFile } from 'fs/promises';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dir = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dir, '..', 'public', 'items');

const SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="liquid" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7ecbff"/>
      <stop offset="100%" stop-color="#1565c0"/>
    </linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#90caf9" stop-opacity="0.15"/>
    </linearGradient>
  </defs>
  <ellipse cx="64" cy="118" rx="28" ry="6" fill="#000" opacity="0.2"/>
  <rect x="52" y="18" width="24" height="12" rx="4" fill="#8d6e63"/>
  <path d="M44 30 Q64 24 84 30 L78 96 Q64 108 50 96 Z" fill="url(#liquid)" stroke="#0d47a1" stroke-width="2"/>
  <path d="M48 34 Q64 30 76 34 L72 92 Q64 100 56 92 Z" fill="url(#glass)"/>
  <ellipse cx="58" cy="48" rx="6" ry="10" fill="#fff" opacity="0.35"/>
  <text x="64" y="112" text-anchor="middle" font-size="11" fill="#e3f2fd" font-family="sans-serif">MP+30</text>
</svg>`;

await mkdir(OUT, { recursive: true });
await writeFile(join(OUT, 'mana-potion.svg'), SVG);
// PNG alias: copy SVG path used as .png name for compatibility (browsers load SVG)
await writeFile(join(OUT, 'mana-potion.png'), SVG);

console.log('Mana potion icon saved to public/items/');
