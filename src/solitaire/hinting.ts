import { entry } from '../game/errors.ts';
import { DEAL, dealable, fits, type Level, type Move, moved, runOf, shownAs, type Spider } from './spider.ts';

interface Weights {
  readonly done: number;
  readonly covered: number;
  readonly closed: number;
  readonly empty: number;
  readonly suited: number;
  readonly ordered: number;
  readonly long: number;
  readonly broken: number;
}

interface Reached {
  readonly table: Spider;
  readonly moves: readonly Move[];
  readonly worth: number;
}

interface Plan {
  readonly at: string;
  readonly covered: number;
  readonly move: Move;
  readonly next: string;
  readonly rest: readonly Move[];
}

const UNKNOWN = -1;
const LOOKED = 700;
const WIDE = 12;
const WEIGHTS: Readonly<Record<Level, Weights>> = {
  1: { done: 272, covered: 14.6, closed: 5.6, empty: 0.8, suited: 1.3, ordered: 0.2, long: 0, broken: 0.6 },
  2: { done: 248, covered: 18.2, closed: 11, empty: 2.6, suited: 7.4, ordered: 0.3, long: 0.12, broken: 2.3 },
  4: { done: 4950, covered: 19.3, closed: 15.9, empty: 14.2, suited: 40.7, ordered: 1.5, long: 0.04, broken: 0.84 },
};

function coveredIn({ columns }: Spider): number {
  return columns.reduce((total, { covered }) => total + covered, 0);
}

function worthOf({ columns, done, level }: Spider): number {
  const weights = WEIGHTS[level];
  let worth = done.length * weights.done;
  for (const { cards, covered } of columns) {
    if (cards.length === 0) worth += weights.empty;
    else worth -= covered * weights.covered + (covered > 0 ? weights.closed : 0);
    let run = 1;
    for (let index = covered + 1; index <= cards.length; index += 1) {
      const over = cards[index];
      const under = cards[index - 1];
      const [upper, lower] = [over, under].map(id => (id === undefined || id === UNKNOWN ? null : shownAs(id, level)));
      const ordered = upper !== null && upper !== undefined && lower?.rank === upper.rank + 1;
      if (ordered && lower.suit === upper.suit) {
        run += 1;
        worth += weights.suited;
        continue;
      }
      worth += run * run * weights.long;
      run = 1;
      if (over !== undefined) worth += ordered ? weights.ordered : -weights.broken;
    }
  }
  return worth;
}

function shapeOf({ columns, stock }: Spider): string {
  return [stock.length, ...columns.map(({ cards }) => cards.join())].join('|');
}

function looseShapeOf({ columns }: Spider): string {
  return columns.map(({ cards }) => cards.join()).sort().join('|');
}

function foreseen(table: Spider, move: Move): Spider {
  const after = moved(table, move);
  return { ...after, columns: after.columns.map(({ cards, covered }, index) => ({ cards: cards.length > 0 && covered < entry(table.columns, index, 'column').covered ? [...cards.slice(0, covered), UNKNOWN] : cards, covered })) };
}

function movesOf(table: Spider): Move[] {
  const { columns } = table;
  const empty = columns.findIndex(({ cards }) => cards.length === 0);
  const known = columns.flatMap(({ cards }, index) => (cards.at(-1) === UNKNOWN ? [] : [index]));
  return known.flatMap(from => {
    const column = entry(columns, from, 'column');
    return Array.from({ length: Math.min(runOf(table, column), column.cards.length) }, (_, index) => index + 1)
      .flatMap(count => known.filter(to => entry(columns, to, 'column').cards.length > 0 || (to === empty && count < column.cards.length)).map(to => ({ from, count, to })))
      .filter(move => fits(table, move));
  });
}

function planned(table: Spider): readonly Move[] {
  const seen = new Set([looseShapeOf(table)]);
  let best: Reached = { table, moves: [], worth: worthOf(table) };
  let edge: readonly Reached[] = [best];
  while (edge.length > 0 && seen.size <= LOOKED) {
    const next: Reached[] = [];
    for (const reached of edge) for (const move of movesOf(reached.table)) {
      const after = foreseen(reached.table, move);
      const shape = looseShapeOf(after);
      if (seen.has(shape)) continue;
      seen.add(shape);
      const found = { table: after, moves: [...reached.moves, move], worth: worthOf(after) };
      next.push(found);
      if (found.worth > best.worth) best = found;
    }
    edge = next.sort((one, other) => other.worth - one.worth).slice(0, WIDE);
  }
  return best.moves.length === 0 && dealable(table) ? [DEAL] : best.moves;
}

export function hinting(): (table: Spider) => Move | null {
  let plan: Plan | null = null;
  return table => {
    const at = shapeOf(table);
    if (plan?.at === at) return plan.move;
    const covered = coveredIn(table);
    const [move, ...rest] = plan?.next === at && plan.covered === covered && plan.rest.length > 0 ? plan.rest : planned(table);
    plan = move === undefined ? null : { at, covered, move, next: shapeOf(moved(table, move)), rest };
    return move ?? null;
  };
}
