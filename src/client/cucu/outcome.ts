import type { TableView } from '../../cucu/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { survival } from '../sides.ts';

export function renderOutcome(view: AnyView, { deal, outcome, players, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  renderCounts(view, seats => [row('vite', seats.map(seat => String(entry(players, seat, 'player').lives)))]);
  const final = { winners: outcome.winners, points: players.map(({ lives }) => lives) };
  renderEnding(view, { title: survival(view, final), detail: `dopo ${String(deal)} mani` }, final, ready);
}
