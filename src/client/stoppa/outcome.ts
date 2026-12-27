import { entry } from '../../game/errors.ts';
import type { Outcome } from '../../stoppa/state.ts';
import type { TableView } from '../../stoppa/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, row, showOutcome } from '../ending.ts';
import { seatName } from '../seat.ts';
import { victory } from '../sides.ts';

function signed(change: number): string {
  return change > 0 ? `+${String(change)}` : String(change);
}

function closing(view: AnyView, { closer, special }: Outcome): string {
  const own = closer === view.you;
  if (special === null) return own ? 'hai stoppato!' : `${seatName(view, closer)} ha stoppato`;
  if (special === 'kings') return own ? 'hai quattro re!' : `${seatName(view, closer)} ha quattro re`;
  return own ? 'non hai figure!' : `${seatName(view, closer)} non ha figure`;
}

export function renderOutcome(view: AnyView, { outcome, phase, players, quick, ready, round }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  const { counts, special, winners } = outcome;
  renderCounts(view, seats => {
    const own = seats.map(seat => entry(counts, seat, 'count'));
    return [
      row('piatti piccoli', own.map(({ small }) => String(small))),
      row('piatto grosso', own.map(({ big }) => (big > 0 ? '✓' : ''))),
      row('stoppata', own.map(({ stop }) => signed(stop))),
      row('mano', own.map(({ change }) => signed(change))),
      row('fiches', seats.map(seat => String(entry(players, seat, 'player').chips))),
    ];
  });
  const title = closing(view, outcome);
  const unplayed = special === null ? '' : 'la stoppata non si gioca, pagano tutti';
  const final = { winners, points: players.map(({ chips }) => chips) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: unplayed === '' ? title : `${title}: ${unplayed}` }, final, ready);
  else renderEnding(view, { title, detail: [unplayed, quick ? '' : `mano ${String(round)} di ${String(players.length)}`].filter(text => text !== '').join(' · ') }, null, ready);
}
