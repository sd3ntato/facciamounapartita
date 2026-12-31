import { HAND } from '../../petrangola/moves.ts';
import type { TableView } from '../../petrangola/table.ts';
import { answer } from '../answering.ts';
import { element, show } from '../dom.ts';
import { pickedCards, toggle } from '../picking.ts';
import { changed, mine, shownTable } from '../store.ts';
import { tableOf } from '../tables.ts';

let wanted: readonly number[] = [];

export function choosing(): boolean {
  const table = shownTable();
  return table !== null && tableOf('trentuno', table).phase === 'play' && mine();
}

export function keepWanted({ monte, phase }: TableView): void {
  wanted = phase === 'play' ? wanted.filter(id => monte?.includes(id) === true) : [];
}

export function isWanted(id: number): boolean {
  return wanted.includes(id);
}

export function want(id: number): void {
  if (!choosing()) return;
  wanted = isWanted(id) ? wanted.filter(other => other !== id) : [...wanted, id];
  changed();
}

export function choose(id: number): void {
  if (choosing()) toggle(id, HAND);
}

function monteUnder(from: DOMRect): number | null {
  const [x, y] = [from.x + from.width / 2, from.y + from.height / 2];
  const under = [...document.querySelectorAll<HTMLElement>('#monte .card')].find(shown => {
    const box = shown.getBoundingClientRect();
    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
  });
  return under === undefined ? null : Number(under.dataset.card);
}

export function dropOn(id: number, from: DOMRect): void {
  const taken = choosing() ? monteUnder(from) : null;
  if (taken !== null) answer({ type: 'barter', cards: [id], take: [taken] });
  changed();
}

export function firstChoice(): void {
  const table = shownTable();
  if (table === null) return;
  const { phase } = tableOf('trentuno', table);
  if (phase === 'peek') answer({ type: 'keep' });
  else answer({ type: 'barter', cards: pickedCards(), take: wanted });
}

export function secondChoice(): void {
  const table = shownTable();
  if (table === null) return;
  const { phase, knocker } = tableOf('trentuno', table);
  answer({ type: phase === 'peek' ? 'switch' : knocker === null ? 'knock' : 'rest' });
}

export function renderChoices({ phase, knocker }: TableView): void {
  const peeking = phase === 'peek';
  const asked = (peeking || phase === 'play') && mine();
  show('bets', asked);
  if (!asked) return;
  const count = pickedCards().length;
  const first = element('first', HTMLButtonElement);
  first.disabled = !peeking && (count === 0 || count !== wanted.length);
  first.textContent = peeking ? 'tengo le mie' : count === HAND && wanted.length === HAND && knocker === null ? 'cambio e busso' : 'cambio';
  element('second', HTMLButtonElement).textContent = peeking ? 'prendo il monte' : knocker === null ? 'busso' : 'sto';
}
