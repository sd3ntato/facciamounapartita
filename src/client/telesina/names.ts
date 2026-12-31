import { entry } from '../../game/errors.ts';
import type { TableView } from '../../telesina/table.ts';
import { lowestFor, type Shape, worthOf } from '../../telesina/worth.ts';

const FACES = new Map([[11, ['fante', 'fanti']], [12, ['donna', 'donne']], [13, ['re', 're']], [14, ['asso', 'assi']]]);

function one(rank: number): string {
  return FACES.get(rank)?.[0] ?? String(rank);
}

function many(rank: number): string {
  return FACES.get(rank)?.[1] ?? String(rank);
}

const NAMED: Readonly<Record<Shape, (top: number, next: number) => string>> = {
  high: top => `carta alta, ${one(top)}`,
  pair: top => `coppia di ${many(top)}`,
  pairs: (top, next) => `doppia coppia, ${many(top)} e ${many(next)}`,
  three: top => `tris di ${many(top)}`,
  straight: top => `scala fino a ${one(top)}`,
  full: (top, next) => `full, ${many(top)} e ${many(next)}`,
  flush: () => 'colore',
  four: top => `poker di ${many(top)}`,
  royal: () => 'scala reale',
};

export function handName(cards: readonly number[], { players }: TableView): string {
  const { shape, ranks } = worthOf(cards, lowestFor(players.length));
  const top = entry(ranks, 0, 'rank');
  return NAMED[shape](top, ranks[1] ?? top);
}
