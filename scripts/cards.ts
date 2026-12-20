import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [source] = process.argv.slice(2);
if (source === undefined) throw new Error('usage: node scripts/cards.ts <vector-playing-cards/cards-svg>');
const TARGET = 'site/cards';
const WIDTH = '180';
const QUALITY = '82';
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['S', 'H', 'D', 'C'];
const names = [...RANKS.flatMap(rank => SUITS.map(suit => `${rank}${suit}`)), 'Joker1', 'Joker2'];
const scratch = mkdtempSync(join(tmpdir(), 'cards-'));
rmSync(TARGET, { recursive: true, force: true });
mkdirSync(TARGET);
for (const name of names) {
  const png = join(scratch, `${name}.png`);
  execFileSync('rsvg-convert', ['-w', WIDTH, join(source, `${name}.svg`), '-o', png]);
  execFileSync('cwebp', ['-quiet', '-q', QUALITY, png, '-o', join(TARGET, `${name}.webp`)]);
}
rmSync(scratch, { recursive: true });
