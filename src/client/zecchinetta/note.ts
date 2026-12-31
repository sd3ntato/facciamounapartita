import { entry } from '../../game/errors.ts';
import { card, rankName } from '../../game/neapolitan.ts';
import type { TableView } from '../../zecchinetta/table.ts';
import type { AnyView } from '../../views.ts';
import { amountOf } from '../betting/chips.ts';
import { seatStatus } from '../seat.ts';

function theCard(id: number): string {
  const { rank } = card(id);
  return rank === 1 ? 'l’asso' : `il ${rankName(rank)}`;
}

function gained({ you }: AnyView, { result, dealer }: TableView): string {
  const change = result === null ? 0 : entry(result.changes, you ?? dealer, 'change');
  if (change === 0) return you === null ? 'il banco è pari' : 'non vinci e non perdi';
  const verb = you === null ? (change > 0 ? 'il banco vince' : 'il banco perde') : change > 0 ? 'vinci' : 'perdi';
  return `${verb} ${amountOf(Math.abs(change))}`;
}

function happened({ event, gone, lanes, bank }: TableView): string {
  const [last] = gone.slice(-1);
  switch (event) {
    case 'dealt': return 'adesso la carta del banco';
    case 'bank': return bank === null ? '' : `il banco ha ${theCard(bank)}: se torna, perde`;
    case 'opened': return `esce ${theCard(entry(lanes, lanes.length - 1, 'lane').card)}`;
    case 'lost': return last === undefined ? 'vince il banco' : `torna ${theCard(last)}: vince il banco`;
    case 'dead': return last === undefined ? '' : `${theCard(last)} non conta più`;
    case 'paid': return 'torna la carta del banco: paga tutte le puntate';
  }
}

export function note(view: AnyView, table: TableView): string {
  const { phase, turn, result, event, lanes } = table;
  if (phase === 'over') return 'partita finita';
  if (result !== null) {
    const why = event === 'paid' ? 'il banco paga' : result.passes ? 'il banco prende e passa' : 'vince il banco';
    return `${why}: ${gained(view, table)}`;
  }
  if (phase === 'turning') return happened(table);
  if (turn !== view.you) return `tocca a ${seatStatus(view, turn)}`;
  return lanes.filter(({ fate }) => fate === 'open').length > 1 ? 'tocca a te: tocca una carta e punta' : 'tocca a te: quanto punti?';
}
