import { entry } from '../../game/errors.ts';
import { roundsFor } from '../../terziglio/deal.ts';
import { NEEDED } from '../../terziglio/score.ts';
import type { TableView } from '../../terziglio/table.ts';
import { thirdsIn } from '../../tressette/cards.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { seatName } from '../seat.ts';
import { victory } from '../sides.ts';
import { signed } from '../signed.ts';
import { written } from '../tressette/written.ts';

export function renderOutcome(view: AnyView, table: TableView): void {
  const { best, outcome, phase, players, quick, ready, round } = table;
  showOutcome(outcome !== null);
  if (outcome === null || best === null) return;
  const { thirds, swept, buried, last, changes, winners } = outcome;
  renderCounts(view, seats => [
    row('prese', seats.map(seat => String(entry(players, seat, 'player').tricks))),
    row('ultima e monte', seats.map(seat => (seat === last ? `1 + ${thirdsIn(buried) === 0 ? '0' : written(thirdsIn(buried))}` : ''))),
    row('mano', seats.map(seat => signed(entry(changes, seat, 'change')))),
    ...quick ? [] : [row('totale', seats.map(seat => signed(entry(players, seat, 'player').score)))],
  ]);
  const own = best.seat === view.you;
  const title = `${own ? 'fai' : `${seatName(view, best.seat)} fa`} ${written(thirds)}`;
  const details = [`${best.contract}, ne servivano ${String(NEEDED)}`, swept ? 'cappotto, raddoppia' : '', quick ? '' : `mano ${String(round)} di ${String(roundsFor(players.length))}`].filter(text => text !== '');
  const final = { winners, points: quick ? null : players.map(({ score }) => score) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: [title, ...details].join(' · ') }, final, ready);
  else renderEnding(view, { title, detail: details.join(' · ') }, null, ready);
}
