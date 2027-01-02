import { CHIPS } from '../../game/betting.ts';
import { entry } from '../../game/errors.ts';
import type { TableView } from '../../zecchinetta/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { victory } from '../sides.ts';
import { signed } from '../signed.ts';

export function renderOutcome(view: AnyView, { deal, outcome, players, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  const chips = players.map(player => player.chips);
  renderCounts(view, seats => [
    row('fiches', seats.map(seat => String(entry(chips, seat, 'chips')))),
    row('in tutto', seats.map(seat => signed(entry(chips, seat, 'chips') - CHIPS))),
  ]);
  const final = { winners: outcome.winners, points: chips };
  renderEnding(view, { title: victory(view, final), detail: `dopo ${String(deal)} mani` }, final, ready);
}
