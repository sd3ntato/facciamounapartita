import type { Play } from '../../rubamazzo/moves.ts';
import type { AnyTable } from '../../views.ts';
import { element, make, show } from '../dom.ts';
import { back, face } from '../face.ts';
import { rearrange } from '../rearranging.ts';
import { renew } from '../renewing.ts';
import { store } from '../store.ts';
import { laying, playable, type Plays } from './laying.ts';
import type { TakingTable } from './tables.ts';

const MANY = 6;

export function renderStock(stock: number, empty: string): void {
  const left = back();
  left.classList.toggle('spent', stock === 0);
  renew(element('stock', HTMLElement), [left]);
  element('left-over', HTMLElement).textContent = stock > 0 ? `mazzo ${String(stock)}` : empty;
}

export function reachable(plays: Plays, table: AnyTable): readonly Play[] {
  const held = laying.choice?.card ?? store.lifted;
  return held === null || playable() === null || table.hand?.includes(held) !== true ? [] : plays(table, held);
}

export function renderLying(table: TakingTable, plays: readonly Play[]): void {
  const { laid } = laying;
  const lying = laid === null ? table.lying : [...table.lying, laid.card];
  const taken = table.take?.cards ?? (laid === null ? [] : laid.type === 'steal' ? [laid.card] : laid.take.length === 0 ? [] : [...laid.take, laid.card]);
  const reached = plays.flatMap(play => (play.type === 'lay' ? play.take : []));
  const place = element('lying', HTMLElement);
  place.style.setProperty('--count', String(lying.length));
  place.classList.toggle('many', lying.length > MANY);
  place.classList.toggle('taking', taken.length > 0);
  rearrange(place, lying.map(id => {
    const shown = face(id);
    shown.classList.toggle('taken', taken.includes(id));
    shown.classList.toggle('reached', reached.includes(id));
    return shown;
  }));
}

export function cheer(text: string): void {
  show('cheer', text !== '');
  element('cheer', HTMLElement).textContent = text;
}

export function renderChoice(shownFor: (play: Play) => HTMLElement[]): void {
  const { choice } = laying;
  show('choice', choice !== null);
  if (choice === null) return;
  renew(element('options', HTMLElement), choice.options.map(option => {
    const button = make('button', 'option', '');
    button.type = 'button';
    button.append(...shownFor(option));
    return button;
  }));
}

export function takenFaces(play: Play): HTMLElement[] {
  return play.type === 'lay' ? play.take.map(face) : [];
}
