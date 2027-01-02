import { entry } from '../../game/errors.ts';
import { HAND_POINTS, sweeper, TARGET } from '../../tressette/score.ts';
import type { Count } from '../../tressette/state.ts';
import type { TableView } from '../../tressette/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { seatName } from '../seat.ts';
import { handOver, victory } from '../sides.ts';
import { signed } from '../signed.ts';
import { written } from './written.ts';

export function lines(counts: readonly Count[], bonus: string | null): HTMLTableRowElement[] {
  return [
    row('carte', counts.map(({ thirds }) => written(thirds))),
    row('ultima presa', counts.map(({ last }) => (bonus === null ? (last ? '✓' : '') : last ? '1' : '0'))),
    ...bonus === null ? [] : [row(bonus, counts.map(({ called }) => String(called)))],
    row('mano', counts.map(({ points }) => signed(points))),
  ];
}

function swept(view: AnyView, counts: readonly Count[]): string {
  const seat = sweeper(counts);
  return seat === null ? '' : `cappotto di ${seatName(view, seat)}: ${String(HAND_POINTS)} agli altri`;
}

export function renderOutcome(view: AnyView, { game, outcome, phase, players, quick, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  const losing = game === 'tressette-a-perdere';
  renderCounts(view, firsts => [
    ...lines(firsts.map(seat => entry(outcome.counts, seat, 'count')), losing ? null : 'accusi'),
    ...quick ? [] : [row('totale', firsts.map(seat => String(entry(players, seat, 'player').score)))],
  ]);
  const final = { winners: outcome.winners, points: players.map(({ score }) => score) };
  const cappotto = losing ? swept(view, outcome.counts) : '';
  const goal = losing ? `a ${String(TARGET)} si finisce, vince chi ne ha meno` : `si arriva a ${String(TARGET)}`;
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: cappotto }, final, ready);
  else renderEnding(view, handOver(cappotto === '' ? goal : `${cappotto} · ${goal}`), null, ready);
}
