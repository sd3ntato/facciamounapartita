import { entry } from '../../game/errors.ts';
import { HAND_POINTS, TARGET } from '../../peppa/score.ts';
import type { TableView } from '../../peppa/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { seatName } from '../seat.ts';
import { handOver, victory } from '../sides.ts';
import { signed } from '../signed.ts';

const GOAL = `a ${String(TARGET)} si finisce, vince chi ne ha meno`;

export function renderOutcome(view: AnyView, { outcome, phase, players, quick, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  const { points, sweeper, winners } = outcome;
  renderCounts(view, seats => [
    row('mano', seats.map(seat => signed(entry(points, seat, 'points')))),
    ...quick ? [] : [row('totale', seats.map(seat => String(entry(players, seat, 'player').score)))],
  ]);
  const swept = sweeper === null ? '' : `cappotto di ${seatName(view, sweeper)}: ${String(HAND_POINTS)} agli altri`;
  const final = { winners, points: players.map(({ score }) => score) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: swept }, final, ready);
  else renderEnding(view, handOver(swept === '' ? GOAL : `${swept} · ${GOAL}`), null, ready);
}
