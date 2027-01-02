import { finds, plain } from '../finding.ts';
import { element, show } from './dom.ts';

const ALIASES: Readonly<Record<string, string>> = { scala40: 'scala40 quaranta', stoppa: 'stuppa', tressette: 'tresette', briscola: 'briscola in 5 a chiamata', scopa: 'scopa a 15 quindici', trentuno: '31 petrangola', solitario: 'napoletano', belote: 'belotte', terziglio: 'calabresella bolognese tarocchi', marafone: 'beccaccino maraffa', tarocchino: 'ottocento tarocchi', 'la-fiera': 'mercante in fiera', rubamazzo: 'rubamazzetto', 'sette-e-mezzo': 'mezo 7' };

export function wireFinding(): void {
  const input = element('find', HTMLInputElement);
  const tiles = [...element('games', HTMLElement).querySelectorAll<HTMLElement>('[data-path]')].map(tile => ({ tile, words: plain(`${tile.textContent} ${ALIASES[tile.dataset.path ?? ''] ?? ''}`) }));
  const fitting = (): HTMLElement[] => tiles.filter(({ words }) => finds(words, input.value)).map(({ tile }) => tile);
  const look = (): void => {
    const found = new Set(fitting());
    for (const { tile } of tiles) tile.hidden = !found.has(tile);
    document.body.classList.toggle('finding', input.value.trim() !== '');
    show('nothing', found.size === 0);
  };
  input.addEventListener('input', look);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && input.value.trim() !== '') fitting()[0]?.querySelector('a')?.click();
  });
  if (input.value !== '') look();
}
