import { entry } from '../../game/errors.ts';
import { ENTRY, ROUNDS } from '../../pokerato/stakes.ts';
import type { Outcome } from '../../pokerato/state.ts';
import type { TableView } from '../../pokerato/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { seatName } from '../seat.ts';
import { closedBy, namesOf, victory } from '../sides.ts';
import { signed } from '../signed.ts';

function others({ seats }: AnyView, closer: number): number[] {
  return seats.flatMap((_, seat) => (seat === closer ? [] : [seat]));
}

function headed(view: AnyView, { closer, folded }: Outcome): string {
  if (closer === null) return 'nessuno ha chiuso';
  if (!folded) return closedBy(view, closer);
  if (view.seats.length === 2) return closer === view.you ? `${namesOf(view, others(view, closer))} lascia: il piatto è tuo` : `${seatName(view, closer)} prende il piatto: ${others(view, closer)[0] === view.you ? 'hai lasciato' : `${namesOf(view, others(view, closer))} lascia`}`;
  return closer === view.you ? 'prendi il piatto: gli altri lasciano' : `${seatName(view, closer)} prende il piatto: gli altri lasciano`;
}

function paid({ extra }: Outcome): string {
  if (extra === 0) return '';
  if (extra === 1) return 'due combinazioni: si paga un’altra volta';
  return `una combinazione sola: si paga altre ${String(extra)} volte`;
}

function broke(view: AnyView, { players, quick, round }: TableView): string {
  const seats = players.flatMap(({ chips }, seat) => (chips < ENTRY ? [seat] : []));
  if (quick || seats.length === 0 || round === ROUNDS) return '';
  if (seats.length === 1 && seats[0] === view.you) return 'non hai più fiches per la mano dopo';
  return `${namesOf(view, seats)} non ${seats.length === 1 ? 'ha' : 'hanno'} più fiches per la mano dopo`;
}

function joined(texts: readonly string[]): string {
  return texts.filter(text => text !== '').join(' · ');
}

export function renderOutcome(view: AnyView, table: TableView): void {
  const { outcome, phase, players, quick, ready, round } = table;
  showOutcome(outcome !== null);
  if (outcome === null) return;
  renderCounts(view, seats => [
    row('mano', seats.map(seat => signed(entry(outcome.changes, seat, 'change')))),
    row('fiches', seats.map(seat => String(entry(players, seat, 'player').chips))),
  ]);
  const final = { winners: outcome.winners, points: players.map(({ chips }) => chips) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: joined([headed(view, outcome), paid(outcome), broke(view, table)]) }, final, ready);
  else renderEnding(view, { title: headed(view, outcome), detail: joined([paid(outcome), quick ? '' : `mano ${String(round)} di ${String(ROUNDS)}`]) }, null, ready);
}
