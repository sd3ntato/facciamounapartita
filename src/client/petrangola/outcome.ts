import type { TableView } from '../../petrangola/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { survival } from '../sides.ts';
import { worthName } from './names.ts';

export function renderOutcome(view: AnyView, { deal, outcome, players, quick, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  renderCounts(view, seats => [
    row('ultima mano', seats.map(seat => {
      const { open } = entry(players, seat, 'player');
      return open.length === 0 ? '' : worthName(open);
    })),
    ...quick ? [] : [row('gettoni', seats.map(seat => String(entry(players, seat, 'player').lives)))],
  ]);
  const final = { winners: outcome.winners, points: players.map(({ lives }) => lives) };
  renderEnding(view, { title: survival(view, final), detail: deal === 1 ? '' : `dopo ${String(deal)} mani` }, final, ready);
}
