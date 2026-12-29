import { entry } from '../../game/errors.ts';
import { shareOf, untouched } from '../../scopa/deal.ts';
import type { TableView } from '../../scopa/table.ts';
import { takes } from '../../scopa/taking.ts';
import type { AnyView } from '../../views.ts';
import { element } from '../dom.ts';
import { renew } from '../renewing.ts';
import { cheer, reachable, renderChoice, renderLying, renderStock, takenFaces } from '../taking/board.ts';
import type { Plays } from '../taking/laying.ts';
import { wonPile } from '../won.ts';
import { look } from './look.ts';
import { callName } from './note.ts';
import { scopaTable } from './tables.ts';

export const playsOf: Plays = (shown, card) => {
  const table = scopaTable(shown);
  const options = takes(table, card, table.game);
  return (options.length === 0 ? [[]] : options).map(take => ({ type: 'lay', card, take }));
};

function cheerOf({ call, dealer, stock, take, players, game }: TableView): string {
  if (call !== null) return `${callName(call)}!`;
  if (take === null || take.sweep === null) return '';
  const opening = untouched(stock, players.map(({ cards }) => cards), game);
  return opening && entry(players, dealer, 'player').bonus > 0 ? 'due scope!' : 'scopa!';
}

export function renderBoard({ you }: AnyView, table: TableView): void {
  const own = you === null ? null : entry(look(table).places, you, 'player');
  renew(element('own-won', HTMLElement), you === null || own === null ? [] : wonPile(you, own.won, own.swept));
  renderStock(table.stock, shareOf(table.game).lying === 0 ? '' : 'mazzo finito');
  renderLying(table, reachable(playsOf, table));
  cheer(cheerOf(table));
  renderChoice(takenFaces);
}
