import { stakeOf } from '../../chiamata/score.ts';
import { partnerFor } from '../../chiamata/siding.ts';
import type { TableView } from '../../chiamata/table.ts';
import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { type Headline, ownFirst, renderEnding, showOutcome } from '../ending.ts';
import { listRow, renderRows } from '../rows.ts';
import { seatName } from '../seat.ts';
import { namesOf, victory } from '../sides.ts';
import { signed } from '../signed.ts';

const WORTH = ['', ', vale doppio', ', vale triplo', ', vale quattro volte', ', vale cinque volte'] as const;

function callers(table: TableView, you: number | null): number[] {
  const { best } = table;
  const partner = partnerFor(table, you);
  if (best === null || partner === null) throw new Error('an ended hand has no callers');
  return best.seat === partner ? [partner] : [best.seat, partner];
}

function told(view: AnyView, table: TableView, points: number, needed: number): Headline {
  const seats = callers(table, view.you);
  const others = seats.filter(seat => seat !== view.you);
  const alone = seats.length === 1;
  const detail = `ne servivano ${String(needed)}${entry(WORTH, stakeOf(needed) - 1, 'stake')}`;
  if (others.length === seats.length) return { title: `${namesOf(view, others)} ${alone ? 'fa' : 'fanno'} ${String(points)}${alone ? ' da solo' : ''}`, detail };
  return { title: alone ? `fai ${String(points)} da solo` : `fate ${String(points)} con ${namesOf(view, others)}`, detail };
}

export function renderOutcome(view: AnyView, table: TableView): void {
  const { best, outcome, phase, players, quick, ready, round } = table;
  showOutcome(outcome !== null);
  if (outcome === null || best === null) return;
  const { changes, points, swept, winners } = outcome;
  const seats = ownFirst(players.map((_, seat) => seat), seat => seat === view.you);
  const change = (seat: number): string => signed(entry(changes, seat, 'change'));
  const total = (seat: number): string => signed(entry(players, seat, 'player').score);
  renderRows([
    listRow('', quick ? ['punti'] : ['mano', 'totale']),
    ...seats.map(seat => listRow(seatName(view, seat), quick ? [change(seat)] : [change(seat), total(seat)])),
  ], 'listed');
  const { title, detail } = told(view, table, points, best.points);
  const details = [detail, swept ? 'cappotto, raddoppia' : '', quick ? '' : `mano ${String(round)} di ${String(players.length)}`].filter(text => text !== '');
  const final = { winners, points: quick ? null : players.map(({ score }) => score) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: [title, ...details].join(' · ') }, final, ready);
  else renderEnding(view, { title, detail: details.join(' · ') }, null, ready);
}
