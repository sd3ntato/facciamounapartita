import { entry } from '../game/errors.ts';
import type { Board } from './board.ts';
import { lastSaved } from './keeping.ts';

export interface Holding {
  readonly account: string | null;
  readonly since: number;
}

export async function holding<G, P, T>({ kind: { rules }, room, storage }: Board<G, P, T>): Promise<Holding> {
  const { game, seats } = room;
  const since = await lastSaved(rules, storage, room);
  if (game === null) return { account: null, since };
  const awaited = rules.over(game) ? seats.flatMap((_, seat) => (rules.agreed(game, seat) ? [] : [seat])) : [rules.turn(game)];
  const [seat = null] = awaited;
  return { account: seat === null || awaited.length > 1 ? null : entry(seats, seat, 'seat').account, since };
}
