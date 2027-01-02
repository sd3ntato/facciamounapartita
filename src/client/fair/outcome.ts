import type { TableView } from '../../fair/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { victory } from '../sides.ts';
import { prizeName } from './names.ts';

export function renderOutcome(view: AnyView, { outcome, players, prizes, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  renderCounts(view, seats => [
    ...prizes.map(({ seat, chips }, at) => row(prizeName(at), seats.map(other => (other === seat ? String(chips) : '')))).reverse(),
    row('fiches', seats.map(seat => String(players[seat]?.chips ?? 0))),
  ]);
  const final = { winners: outcome.winners, points: players.map(({ chips }) => chips) };
  renderEnding(view, { title: victory(view, final), detail: '' }, final, ready);
}
