import { TITLES } from '../../game/kin.ts';
import { DUELS } from '../../game/seating.ts';
import type { CupLine } from '../../social.ts';
import { element, make, show } from '../dom.ts';
import { read, write } from './asking.ts';
import { openSocial } from './opening.ts';
import { linked, onSubmit, whenOf } from './parts.ts';
import { cupsOf, words } from './shapes.ts';

const HOUR = 60 * 60 * 1000;

function detail({ game, starts, state, entrants, champion }: CupLine): string {
  const played = TITLES[game].toLowerCase();
  if (state === 'over') return `${played} · ${champion === null ? 'finito' : `ha vinto ${champion}`}`;
  return `${played} · ${state === 'playing' ? 'si sta giocando' : whenOf(starts)} · ${String(entrants)} ${entrants === 1 ? 'iscritto' : 'iscritti'}`;
}

function row(cup: CupLine): HTMLLIElement {
  const line = make('li', '', '');
  line.append(linked(cup.title, `/torneo/${cup.id}`), make('span', 'grey small', detail(cup)));
  return line;
}

async function load(): Promise<void> {
  const found = await read('cups', {}, cupsOf);
  const over = found.filter(({ state }) => state === 'over');
  const next = found.filter(({ state }) => state !== 'over');
  show('empty', next.length === 0);
  element('next', HTMLElement).replaceChildren(...next.map(row));
  show('past', over.length > 0);
  element('ended', HTMLElement).replaceChildren(...over.map(row));
}

function localTime(at: number): string {
  return new Date(at - new Date(at).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

element('game', HTMLSelectElement).replaceChildren(...DUELS.map(game => {
  const option = make('option', '', TITLES[game].toLowerCase());
  option.value = game;
  return option;
}));
const starts = element('starts', HTMLInputElement);
starts.min = localTime(Date.now());
starts.value = localTime(Math.ceil((Date.now() + 24 * HOUR) / HOUR) * HOUR);
onSubmit('organise', async () => {
  const id = await write('new-cup', { title: element('title', HTMLInputElement).value.trim(), game: element('game', HTMLSelectElement).value, starts: new Date(starts.value).getTime(), playing: element('playing', HTMLInputElement).checked }, words);
  location.assign(`/torneo/${id}`);
});
openSocial(load);
