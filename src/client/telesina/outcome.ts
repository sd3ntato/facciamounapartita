import { entry } from '../../game/errors.ts';
import { ENTRY, ROUNDS } from '../../telesina/deal.ts';
import type { TableView } from '../../telesina/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { seatName } from '../seat.ts';
import { handOver, victory } from '../sides.ts';
import { signed } from '../signed.ts';
import { handName } from './names.ts';

function broke(view: AnyView, { players, quick, round }: TableView): string {
  const seat = players.findIndex(({ chips }) => chips < ENTRY);
  if (quick || seat < 0 || round === ROUNDS) return '';
  return seat === view.you ? 'non hai più fiches per la mano dopo' : `${seatName(view, seat)} non ha più fiches per la mano dopo`;
}

export function renderOutcome(view: AnyView, table: TableView): void {
  const { outcome, award, phase, players, ready, round } = table;
  showOutcome(outcome !== null);
  if (outcome === null) return;
  const { changes, winners } = outcome;
  renderCounts(view, seats => [
    ...award?.compared === true ? [row('carte', seats.map(seat => (entry(players, seat, 'player').covered === 0 ? handName(entry(players, seat, 'player').open, table) : '')))] : [],
    row('mano', seats.map(seat => signed(entry(changes, seat, 'change')))),
    row('fiches', seats.map(seat => String(entry(players, seat, 'player').chips))),
  ]);
  const final = { winners, points: players.map(({ chips }) => chips) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: broke(view, table) }, final, ready);
  else renderEnding(view, award === null ? handOver('') : { title: award.seat === view.you ? 'prendi il piatto' : `il piatto va a ${seatName(view, award.seat)}`, detail: `mano ${String(round)} di ${String(ROUNDS)}` }, null, ready);
}
