import { OPENING } from '../../scala40/play.ts';
import type { TableView } from '../../scala40/table.ts';
import type { AnyView } from '../../views.ts';
import { seatStatus } from '../seat.ts';
import { stagedPoints } from './intents.ts';
import { laying, stagedCards, unfinished, UNFINISHED } from '../laying/laying.ts';
import { holdingTaken } from './laying.ts';

export function note(view: AnyView, table: TableView): string {
  if (table.phase === 'scored') return 'mano finita';
  if (table.phase === 'over') return 'partita finita';
  if (table.turn !== view.you) return `tocca a ${seatStatus(view, table.turn)}`;
  if (table.phase === 'draw') return 'tocca a te: pesca dal mazzo o dal pozzo';
  if (holdingTaken(table) && !stagedCards().some(id => id === table.taken)) return 'usa la carta presa, o rimettila sul pozzo';
  if (laying.staged.length === 0) return 'trascina le carte sul tavolo, poi una sul pozzo';
  if (unfinished()) return UNFINISHED;
  const progress = table.players[table.turn]?.opened === true ? '' : `apertura ${String(stagedPoints())} su ${String(OPENING)} · `;
  return `${progress}si calano quando scarti`;
}
