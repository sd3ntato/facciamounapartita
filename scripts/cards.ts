import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, parse } from 'node:path';

const [source, target, width] = process.argv.slice(2);
if (source === undefined || target === undefined || width === undefined) throw new Error('usage: node scripts/cards.ts <folder of svg cards> <site folder> <width>');
const QUALITY = '82';
const names = readdirSync(source).filter(file => file.endsWith('.svg')).map(file => parse(file).name);
const scratch = mkdtempSync(join(tmpdir(), 'cards-'));
rmSync(target, { recursive: true, force: true });
mkdirSync(target);
for (const name of names) {
  const png = join(scratch, `${name}.png`);
  execFileSync('rsvg-convert', ['-w', width, join(source, `${name}.svg`), '-o', png]);
  execFileSync('cwebp', ['-quiet', '-q', QUALITY, png, '-o', join(target, `${name}.webp`)]);
}
rmSync(scratch, { recursive: true });
