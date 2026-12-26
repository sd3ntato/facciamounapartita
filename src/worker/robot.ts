import { apply } from '../game/command.ts';
import { automatic, type Room } from '../game/room.ts';
import { type Board, keep, show } from './board.ts';
import { affordable } from './costs.ts';
import { conclude } from './daily.ts';
import { schedule } from './keeping.ts';
import { settle } from './settling.ts';

async function finish<G, P, T>(board: Board<G, P, T>, draft: Room<G>): Promise<void> {
  const before = board.room;
  await keep(board, draft);
  await conclude(board, before);
  show(board, null);
  await settle(board, before);
}

export async function playBot<G, P, T>(board: Board<G, P, T>, seat: number): Promise<void> {
  const { rules } = board.kind;
  const address = board.sockets.someone();
  if (address !== null && !await affordable(board.env, `bots ${address}`)) {
    await schedule(rules, board.storage, board.room);
    return;
  }
  const before = board.room;
  if (before.game === null) throw new Error('a bot has the turn without a game');
  const people = before.seats.flatMap((held, index) => (automatic(held) ? [] : [index]));
  const draft = structuredClone(before);
  apply(rules, draft, seat, { type: 'play', play: rules.decide(rules.table(before.game, seat), seat, people) }, () => true);
  await finish(board, draft);
}

export async function proceed<G, P, T>(board: Board<G, P, T>): Promise<void> {
  const draft = structuredClone(board.room);
  if (draft.game === null) throw new Error('nothing is resting on an empty table');
  draft.game = board.kind.rules.proceed(draft.game);
  await finish(board, draft);
}
