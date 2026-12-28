import { entry } from '../../game/errors.ts';
import type { Play } from '../../rubamazzo/moves.ts';
import type { TableView } from '../../rubamazzo/table.ts';
import { playsOf as playsWith } from '../../rubamazzo/taking.ts';
import type { AnyView } from '../../views.ts';
import { element, make } from '../dom.ts';
import { back, face } from '../face.ts';
import { sideOf } from '../players.ts';
import { renew } from '../renewing.ts';
import { seatName } from '../seat.ts';
import { tableOf } from '../tables.ts';
import { reachable, renderChoice, renderLying, renderStock, takenFaces } from '../taking/board.ts';
import { laying, type Plays } from '../taking/laying.ts';

const TALLEST = 4;

export const playsOf: Plays = (shown, card) => {
  const { lying, players, turn } = tableOf('rubamazzo', shown);
  return playsWith({ lying, tops: players.map(({ top }) => top) }, card, turn);
};

function heap(view: AnyView, table: TableView, seat: number, reached: readonly number[]): HTMLElement {
  const { won, top } = entry(table.players, seat, 'player');
  const shown = make('div', `heap ${sideOf(view, seat)}`, '');
  shown.dataset.won = String(seat);
  shown.dataset.key = String(seat);
  shown.classList.toggle('empty', top === null);
  shown.classList.toggle('reached', reached.includes(seat));
  shown.classList.toggle('robbed', table.take?.from === seat || (laying.laid?.type === 'steal' && laying.laid.from === seat));
  shown.append(...Array.from({ length: Math.min(TALLEST, won - 1) }, back), ...(top === null ? [] : [face(top)]));
  return shown;
}

function optionFor(view: AnyView, { players }: TableView): (play: Play) => HTMLElement[] {
  return play => {
    if (play.type === 'lay') return takenFaces(play);
    const { top } = entry(players, play.from, 'player');
    if (top === null) throw new Error('nobody can steal an empty pile');
    return [face(top), make('span', 'small', `il mazzo di ${seatName(view, play.from)}`)];
  };
}

export function renderBoard(view: AnyView, table: TableView): void {
  const plays = reachable(playsOf, table);
  const reached = plays.flatMap(play => (play.type === 'steal' ? [play.from] : []));
  renderStock(table.stock, 'mazzo finito');
  renderLying(table, plays);
  renew(element('heaps', HTMLElement), table.players.map((_, seat) => heap(view, table, seat, reached)));
  renderChoice(optionFor(view, table));
}
