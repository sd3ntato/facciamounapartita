import { contenders } from '../../game/betting.ts';
import { entry } from '../../game/errors.ts';
import type { Award } from '../../telesina/state.ts';
import type { TableView } from '../../telesina/table.ts';
import { HAND } from '../../telesina/worth.ts';
import type { AnyView } from '../../views.ts';
import { seatName, seatStatus } from '../seat.ts';
import { handName } from './names.ts';

function won(view: AnyView, table: TableView, { seat, compared }: Award): string {
  const taker = seat === view.you ? 'prendi tu' : `prende ${seatName(view, seat)}`;
  return compared ? `${taker}: ${handName(entry(table.players, seat, 'player').open, table)}` : `${taker}: gli altri lasciano`;
}

function gathering({ players, stock }: TableView): string {
  const [first, ...others] = contenders(players);
  if (first === undefined || others.length === 0) return 'gli altri lasciano';
  return stock > 0 && entry(players, first, 'player').open.length < HAND - 1 ? 'altra carta' : 'si scoprono le carte';
}

export function note(view: AnyView, table: TableView): string {
  const { award, phase, turn, hand } = table;
  if (phase === 'over') return 'partita finita';
  if (phase === 'scored') return 'mano finita';
  if (award !== null) return won(view, table, award);
  if (phase === 'gather') return gathering(table);
  if (turn !== view.you || hand === null) return `tocca a ${seatStatus(view, turn)}`;
  return `tocca a te: hai ${handName(hand, table)}`;
}
