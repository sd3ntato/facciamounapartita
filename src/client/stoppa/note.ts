import { entry } from '../../game/errors.ts';
import { card, suitName } from '../../game/neapolitan.ts';
import { pointOf, pointsOf } from '../../stoppa/point.ts';
import { nextRank } from '../../stoppa/run.ts';
import type { Award } from '../../stoppa/state.ts';
import type { TableView } from '../../stoppa/table.ts';
import type { AnyView } from '../../views.ts';
import { seatName, seatStatus } from '../seat.ts';
import { countedNow } from './board.ts';

const RANKS = new Map([[8, 'fante'], [9, 'cavallo'], [10, 're']]);

function described(group: readonly number[]): string {
  const [first] = group;
  if (first === undefined) throw new Error('there is no point to describe');
  return `${group.length === 1 ? '1 carta' : `${String(group.length)} carte`} di ${suitName(card(first).suit)}, ${String(pointsOf(group))} punti`;
}

function won(view: AnyView, { seat, shown }: Award): string {
  const taker = seat === view.you ? 'prendi tu' : `prende ${seatName(view, seat)}`;
  const point = entry(shown, seat, 'point');
  return point.length === 0 ? `${taker}: gli altri lasciano` : `${taker}: ${described(point)}`;
}

function running(view: AnyView, { run, gone }: TableView): string {
  const last = run.at(-1);
  if (last === undefined) throw new Error('nobody has started a run');
  const rank = nextRank(gone, card(last.card).rank);
  const layer = last.seat === view.you ? 'giochi tu' : `gioca ${seatName(view, last.seat)}`;
  return rank === null ? layer : `${layer}, ora serve ${RANKS.has(rank) ? `il ${RANKS.get(rank) ?? ''}` : `un ${String(rank)}`}`;
}

export function note(view: AnyView, table: TableView): string {
  const { award, phase, turn } = table;
  if (phase === 'over') return 'partita finita';
  if (phase === 'scored') return 'mano finita';
  if (award !== null) return won(view, award);
  if (phase === 'run') return running(view, table);
  if (turn !== view.you) return `tocca a ${seatStatus(view, turn)}`;
  if (phase === 'open') return 'tocca a te: scegli da che carta partire';
  return `tocca a te: hai ${described(pointOf(countedNow(table)))}`;
}
