import { entry } from '../../game/errors.ts';
import type { TableView } from '../../rubamazzo/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { victory } from '../sides.ts';

export function renderOutcome(view: AnyView, { outcome, players, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  renderCounts(view, seats => [row('carte', seats.map(seat => String(entry(players, seat, 'player').won)))]);
  const final = { winners: outcome.winners, points: players.map(({ won }) => won) };
  renderEnding(view, { title: victory(view, final), detail: '' }, final, ready);
}
