import { ROUNDS } from '../../bolognese/deal.ts';
import type { TableView } from '../../bolognese/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { seatName } from '../seat.ts';
import { victory } from '../sides.ts';
import { signed } from '../signed.ts';
import { sideRows } from '../tarocchino/outcome.ts';

export function renderOutcome(view: AnyView, { best, outcome, phase, players, quick, ready, round }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null || best === null) return;
  const { sides, changes, winners } = outcome;
  renderCounts(view, seats => [
    ...sideRows(seats.map(seat => entry(sides, seat, 'side'))),
    row('punti', seats.map(seat => String(entry(sides, seat, 'side').gain))),
    row('poste', seats.map(seat => signed(entry(changes, seat, 'change')))),
    ...quick ? [] : [row('totale', seats.map(seat => signed(entry(players, seat, 'player').score)))],
  ]);
  const title = `${best.seat === view.you ? 'fai' : `${seatName(view, best.seat)} fa`} ${String(entry(sides, best.seat, 'side').gain)} punti contro ${String(entry(sides, (best.seat + 1) % sides.length, 'side').gain)}`;
  const details = [best.contract === 'unaided' ? 'di suo, le poste raddoppiano' : '', quick ? '' : `mano ${String(round)} di ${String(ROUNDS)}`].filter(text => text !== '');
  const final = { winners, points: quick ? null : players.map(({ score }) => score) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: [title, ...details].join(' · ') }, final, ready);
  else renderEnding(view, { title, detail: details.join(' · ') }, null, ready);
}
