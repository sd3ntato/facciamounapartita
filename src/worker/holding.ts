import { entry } from '../game/errors.ts';
import { awaited, type Board, passedAt } from './board.ts';

export interface Holding {
  readonly account: string | null;
  readonly since: number;
}

export async function holding<G, P, T>(board: Board<G, P, T>): Promise<Holding> {
  const { kind, room } = board;
  const [seat = null, ...others] = awaited(kind, room);
  return { account: seat === null || others.length > 0 ? null : entry(room.seats, seat, 'seat').account, since: await passedAt(board) };
}
