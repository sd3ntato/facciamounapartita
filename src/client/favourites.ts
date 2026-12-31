import { list, text } from '../fields.ts';
import { element } from './dom.ts';

const KEY = 'favourites';
const PATH = /^[\w/-]{1,60}$/u;
const MOST = 100;

function saved(): string[] {
  return list(JSON.parse(localStorage.getItem(KEY) ?? '[]'), MOST, path => text(path, PATH));
}

function toggled(path: string): string[] {
  const known = saved();
  return known.includes(path) ? known.filter(other => other !== path) : [...known, path];
}

export function wireFavourites(): void {
  const games = element('games', HTMLElement);
  const tiles = [...games.querySelectorAll<HTMLElement>('[data-path]')];
  const paint = (): void => {
    const known = saved();
    for (const tile of tiles) tile.querySelector('.star')?.setAttribute('aria-pressed', String(known.includes(tile.dataset.path ?? '')));
  };
  games.prepend(...saved().flatMap(path => tiles.filter(({ dataset }) => dataset.path === path)));
  for (const { dataset: { path }, lastElementChild: star } of tiles) star?.addEventListener('click', () => {
    if (path === undefined) throw new Error('a tile has no path');
    localStorage.setItem(KEY, JSON.stringify(toggled(path)));
    paint();
  });
  paint();
}
