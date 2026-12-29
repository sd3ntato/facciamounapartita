import { openingAt, total } from '../../canasta/score.ts';
import type { TableView } from '../../canasta/table.ts';
import { entry } from '../../game/errors.ts';
import { meldsOf } from '../../game/sides.ts';
import type { AnyView } from '../../views.ts';
import { laying, stagedCards, unfinished, UNFINISHED } from '../laying/laying.ts';
import { ownSide } from '../laying/siding.ts';
import { seatStatus } from '../seat.ts';

export function note(view: AnyView, table: TableView): string {
  if (table.phase === 'over') return 'partita finita';
  if (table.phase === 'scored') return 'mano finita';
  if (table.turn !== view.you) return `tocca a ${seatStatus(view, table.turn)}`;
  const own = ownSide(view.you);
  const opened = meldsOf(table, own).length > 0;
  const opening = `apertura ${String(total(stagedCards()))} su ${String(openingAt(entry(table.sides, own, 'side').score))}`;
  if (table.phase === 'draw') {
    if (laying.staged.length > 0 && !opened) return `${opening} · ora pesca o prendi il pozzo`;
    return table.stock === 0 ? 'mazzo finito: prendi il pozzo, o tocca il mazzo e la mano finisce' : 'tocca a te: pesca dal mazzo o prendi il pozzo';
  }
  if (unfinished()) return UNFINISHED;
  if (laying.staged.length > 0) return `${opened ? '' : `${opening} · `}si calano quando scarti`;
  return 'trascina le carte sul tavolo, poi una sul pozzo';
}
