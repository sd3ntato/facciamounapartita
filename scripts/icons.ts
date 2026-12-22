import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const drawing = readFileSync('site/logogram.svg', 'utf8').replace(/^<svg[^>]*>/, '').replace('</svg>', '');

function icon(box: string, ground: string, stroke: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${ground}<g fill="#111" stroke="#111" stroke-width="${String(stroke)}">${drawing}</g></svg>`;
}

function png(svg: string, width: number, file: string): void {
  execFileSync('rsvg-convert', ['-w', String(width), '-o', `site/icons/${file}`], { input: svg });
}

const small = icon('21 1 320 320', '<rect x="21" y="1" width="320" height="320" rx="70" fill="#fafafa"/>', 9);
const large = icon('-39 -59 440 440', '<rect x="-39" y="-59" width="440" height="440" fill="#fafafa"/>', 2);
writeFileSync('site/icons/favicon.svg', small);
png(small, 96, 'favicon.png');
png(large, 180, 'touch.png');
png(large, 192, '192.png');
png(large, 512, '512.png');
