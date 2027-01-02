import { TARGET } from '../../belote/score.ts';
import type { TableView } from '../../belote/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { seatName } from '../seat.ts';
import { handOver, victory } from '../sides.ts';
import { signed } from '../signed.ts';

export function renderOutcome(view: AnyView, { outcome, bidder, phase, players, quick, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null || bidder === null) return;
  const { sides, made, swept, winners } = outcome;
  renderCounts(view, firsts => {
    const own = firsts.map(seat => entry(sides, seat, 'side'));
    return [
      row('carte', own.map(({ cards }) => String(cards))),
      ...own.some(({ melds, belote }) => melds + belote > 0) ? [row('dichiarazioni', own.map(({ melds, belote }) => String(melds + belote)))] : [],
      row('mano', own.map(({ gain }) => signed(gain))),
      ...quick ? [] : [row('totale', firsts.map(seat => String(entry(players, seat, 'player').score)))],
    ];
  });
  const taking = made ? '' : `${bidder === view.you ? 'avevi preso tu e non basta' : `aveva preso ${seatName(view, bidder)} e non basta`}: punti agli altri`;
  const details = [swept ? 'cappotto' : '', taking].filter(text => text !== '');
  const final = { winners, points: players.map(({ score }) => score) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: details.join(' · ') }, final, ready);
  else renderEnding(view, handOver([...details, `si arriva a ${String(TARGET)}`].join(' · ')), null, ready);
}
