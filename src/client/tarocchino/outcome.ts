import { entry } from '../../game/errors.ts';
import { rowPoints, setPoints } from '../../tarocchino/melds.ts';
import { TARGET } from '../../tarocchino/score.ts';
import type { Side } from '../../tarocchino/state.ts';
import type { TableView } from '../../tarocchino/table.ts';
import type { AnyView } from '../../views.ts';
import { renderCounts, renderEnding, showOutcome } from '../ending.ts';
import { row } from '../rows.ts';
import { handOver, victory } from '../sides.ts';
import { signed } from '../signed.ts';

export function sideRows(own: readonly Side[]): HTMLTableRowElement[] {
  return [
    row('in mano', own.map(({ declared }) => String(declared))),
    row('carte e ultima', own.map(({ cards, last }) => String(cards + last))),
    row('cricche', own.map(({ melds }) => String(setPoints(melds)))),
    row('sequenze', own.map(({ melds }) => String(rowPoints(melds)))),
  ];
}

export function renderOutcome(view: AnyView, { outcome, phase, players, quick, ready }: TableView): void {
  showOutcome(outcome !== null);
  if (outcome === null) return;
  const { sides, winners } = outcome;
  renderCounts(view, firsts => {
    const own = firsts.map(seat => entry(sides, seat, 'side'));
    return [
      ...sideRows(own),
      row('mano', own.map(({ gain }) => signed(gain))),
      ...quick ? [] : [row('totale', firsts.map(seat => String(entry(players, seat, 'player').score)))],
    ];
  });
  const final = { winners, points: players.map(({ score }) => score) };
  if (phase === 'over') renderEnding(view, { title: victory(view, final), detail: '' }, final, ready);
  else renderEnding(view, handOver(`si arriva a ${String(TARGET)}`), null, ready);
}
