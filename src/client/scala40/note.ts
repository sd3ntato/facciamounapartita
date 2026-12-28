import { OPENING } from '../../scala40/play.ts';
import { makeMeld } from '../../scala40/combine.ts';
import type { TableView } from '../../scala40/table.ts';
import type { AnyView } from '../../views.ts';
import { seatStatus } from '../seat.ts';
import { stagedPoints } from './intents.ts';
import { laying, stagedCards, unfinished, UNFINISHED } from '../laying/laying.ts';
import { holdingTaken } from './laying.ts';

function closing({ hand }: TableView): string {
  if (laying.staged.length === 0) return 'scarta una carta, o cala tutto per chiudere';
  if (unfinished()) return UNFINISHED;
  if (laying.staged.some(({ cards }) => makeMeld(cards) === null)) return 'una combinazione non è valida: tocca le carte per riprenderle';
  const missing = (hand?.length ?? 0) - 1 - stagedCards().length;
  if (missing <= 0) return 'scarta e chiudi';
  return missing === 1 ? 'manca una carta per chiudere' : `mancano ${String(missing)} carte per chiudere`;
}

export function note(view: AnyView, table: TableView): string {
  if (table.phase === 'scored') return 'mano finita';
  if (table.phase === 'over') return 'partita finita';
  if (table.turn !== view.you) return `tocca a ${seatStatus(view, table.turn)}`;
  if (table.phase === 'draw') return 'tocca a te: pesca dal mazzo o dal pozzo';
  if (table.game === 'ramino') return closing(table);
  if (holdingTaken(table) && !stagedCards().some(id => id === table.taken)) return 'usa la carta presa, o rimettila sul pozzo';
  if (laying.staged.length === 0) return 'trascina le carte sul tavolo, poi una sul pozzo';
  if (unfinished()) return UNFINISHED;
  const progress = table.players[table.turn]?.opened === true ? '' : `apertura ${String(stagedPoints())} su ${String(OPENING)} · `;
  return `${progress}si calano quando scarti`;
}
