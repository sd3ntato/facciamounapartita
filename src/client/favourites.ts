import { agreed, favouritesIn } from '../social.ts';
import { element } from './dom.ts';
import { savedGrant } from './memory.ts';
import { write } from './social/asking.ts';
import { me, refreshMe, watchMe } from './social/me.ts';
import { nothing } from './social/shapes.ts';

const KEY = 'favourites';
const SHARED_KEY = 'favourites-shared';

let keeping = 0;

function saved(): string[] {
  return favouritesIn(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
}

function save(paths: readonly string[]): void {
  localStorage.setItem(KEY, JSON.stringify(paths));
}

function toggled(path: string): string[] {
  const known = saved();
  return known.includes(path) ? known.filter(other => other !== path) : [...known, path];
}

async function keep(): Promise<void> {
  if (savedGrant() === null) return;
  keeping += 1;
  try {
    await write('favourites', { favourites: saved() }, nothing);
  } finally {
    keeping -= 1;
  }
  await refreshMe();
}

function share(): void {
  keep().catch((error: unknown) => { console.error(error); });
}

export function wireFavourites(): void {
  const games = element('games', HTMLElement);
  const tiles = [...games.querySelectorAll<HTMLElement>('[data-path]')];
  const paint = (): void => {
    const known = saved();
    for (const tile of tiles) tile.querySelector('.star')?.setAttribute('aria-pressed', String(known.includes(tile.dataset.path ?? '')));
  };
  const arrange = (): void => {
    const first = saved().flatMap(path => tiles.filter(({ dataset }) => dataset.path === path));
    games.prepend(...first, ...tiles.filter(tile => !first.includes(tile)));
    paint();
  };
  if (savedGrant() === null) localStorage.removeItem(SHARED_KEY);
  watchMe(() => {
    const known = me();
    if (known === null || keeping > 0) return;
    const own = saved();
    const all = agreed(own, known.favourites, localStorage.getItem(SHARED_KEY) !== null);
    localStorage.setItem(SHARED_KEY, 'yes');
    if (String(all) !== String(own)) {
      save(all);
      arrange();
    }
    if (String(all) !== String(known.favourites ?? [])) share();
  });
  for (const { dataset: { path }, lastElementChild: star } of tiles) star?.addEventListener('click', () => {
    if (path === undefined) throw new Error('a tile has no path');
    save(toggled(path));
    paint();
    share();
  });
  arrange();
}
