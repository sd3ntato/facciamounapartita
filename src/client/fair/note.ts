import { entry } from '../../game/errors.ts';
import type { LotView, TableView } from '../../fair/table.ts';
import type { AnyView } from '../../views.ts';
import { amountOf } from '../betting/chips.ts';
import { seatName, seatStatus } from '../seat.ts';
import { figureName, prizeName, toSeat } from './names.ts';

function lotIn({ lot }: TableView): LotView {
  if (lot === null) throw new Error('nothing is up for auction');
  return lot;
}

function sold(view: AnyView, { best }: LotView): string {
  if (best === null) return 'nessuno lo vuole';
  return `aggiudicato ${toSeat(view, best.seat)} per ${amountOf(best.amount)}`;
}

function drawn(view: AnyView, { prizes, hand, fresh }: TableView): string {
  const last = prizes.at(-1);
  if (last !== undefined) return `${prizeName(prizes.length - 1)}: ${figureName(last.card)}, ${last.seat === null ? 'non ce l’ha nessuno' : `${amountOf(last.chips)} ${toSeat(view, last.seat)}`}`;
  const lost = fresh.filter(id => hand?.includes(id) === true);
  const mine = lost.length === 0 ? 'nessuna è tua' : lost.length === 1 ? `una è tua, ${figureName(entry(lost, 0, 'figure'))}` : `${String(lost.length)} sono tue`;
  if (fresh.length === 1) return `${figureName(entry(fresh, 0, 'figure'))}: niente premio${lost.length === 1 ? ', e la carta era tua' : ''}`;
  return view.you === null ? 'queste non vincono' : `queste non vincono: ${mine}`;
}

export function note(view: AnyView, table: TableView): string {
  const { phase, turn } = table;
  if (phase === 'over') return 'partita finita';
  if (phase === 'sold') return sold(view, lotIn(table));
  if (phase === 'drawn') return drawn(view, table);
  if (turn !== view.you) return phase === 'market' ? `mercato: ${seatStatus(view, turn)} vende qualcosa?` : `tocca a ${seatStatus(view, turn)}`;
  if (phase === 'market') return 'mercato: tocca una carta per venderla';
  const { best } = lotIn(table);
  return best === null ? 'tocca a te: offri?' : `${seatName(view, best.seat)} offre ${String(best.amount)}: rilanci?`;
}
