import { ROUNDS } from '../../bestia/stakes.ts';
import type { TableView } from '../../bestia/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { amountOf } from '../betting/chips.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { victory } from '../sides.ts';
import { signed } from '../signed.ts';

export function renderOutcome(view: AnyView, { outcome, phase, players, pot, quick, ready, round }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  const { counts, winners } = outcome;
  renderCounts(view, seats => [
    row('in bestia', seats.map(seat => String(entry(counts, seat, 'count').falls))),
    row('giro', seats.map(seat => signed(entry(counts, seat, 'count').change))),
    row('fiches', seats.map(seat => String(entry(players, seat, 'player').chips))),
  ]);
  const left = pot === 0 ? '' : `nel piatto ${pot === 1 ? 'resta' : 'restano'} ${amountOf(pot)}`;
  const final = { winners, points: players.map(({ chips }) => chips) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: left }, final, ready);
  else renderEnding(view, { title: 'giro finito', detail: [left, quick ? '' : `giro ${String(round)} di ${String(ROUNDS)}`].filter(text => text !== '').join(' · '), next: 'prossimo giro' }, null, ready);
}
