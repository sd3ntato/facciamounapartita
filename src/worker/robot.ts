import { decide } from '../bot/decide.ts';
import { apply } from '../game/command.ts';
import { tableView } from '../game/view.ts';
import { count } from './accounts.ts';
import { type Board, keep } from './board.ts';
import { affordable } from './costs.ts';
import { schedule } from './keeping.ts';

export async function playBot(board: Board, seat: number, address: string | null): Promise<void> {
  if (address !== null && !await affordable(board.env, `bots ${address}`)) {
    await schedule(board.storage, board.room);
    return;
  }
  const before = board.room;
  if (before.game === null) throw new Error('a bot has the turn without a game');
  const people = before.seats.flatMap((held, index) => (held.bot ? [] : [index]));
  const draft = structuredClone(before);
  apply(draft, seat, decide(tableView(before.game, seat), seat, people));
  await keep(board, draft);
  board.sockets.broadcast(draft, null);
  await count(board.env.DB, before, draft);
}
