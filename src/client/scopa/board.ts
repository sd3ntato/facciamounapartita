import { entry } from '../../game/errors.ts';
import { shareOf } from '../../scopa/deal.ts';
import type { TableView } from '../../scopa/table.ts';
import { takes } from '../../scopa/taking.ts';
import type { AnyView } from '../../views.ts';
import { element, make, show } from '../dom.ts';
import { back, face } from '../face.ts';
import { rearrange } from '../rearranging.ts';
import { renew } from '../renewing.ts';
import { store } from '../store.ts';
import { wonPile } from '../won.ts';
import { laying, playable } from './laying.ts';
import { look } from './look.ts';

const MANY = 6;

function renderStock({ game, stock }: TableView): void {
  const left = back();
  left.classList.toggle('spent', stock === 0);
  renew(element('stock', HTMLElement), [left]);
  element('left-over', HTMLElement).textContent = stock > 0 ? `mazzo ${String(stock)}` : shareOf(game).lying === 0 ? '' : 'mazzo finito';
}

function reachable(table: TableView): number[] {
  const held = laying.choice?.card ?? store.lifted;
  return held === null || playable() === null || table.hand?.includes(held) !== true ? [] : takes(table.lying, held, table.game).flat();
}

function renderLying(table: TableView): void {
  const { laid } = laying;
  const lying = laid === null ? table.lying : [...table.lying, laid.card];
  const taken = table.take?.cards ?? (laid === null || laid.take.length === 0 ? [] : [...laid.take, laid.card]);
  const reached = reachable(table);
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
  show('cheer', table.take !== null && table.take.sweep !== null);
}

function renderChoice(): void {
  const { choice } = laying;
  show('choice', choice !== null);
  if (choice === null) return;
  renew(element('options', HTMLElement), choice.options.map(option => {
    const button = make('button', 'option', '');
    button.type = 'button';
    button.append(...option.map(face));
    return button;
  }));
}

export function renderBoard({ you }: AnyView, table: TableView): void {
  const own = you === null ? null : entry(look(table).places, you, 'player');
  renew(element('own-won', HTMLElement), you === null || own === null ? [] : wonPile(you, own.won, own.swept));
  renderStock(table);
  renderLying(table);
  renderChoice();
}
