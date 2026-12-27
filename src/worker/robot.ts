import { botPlay, botTurn } from '../game/bots.ts';
import { apply } from '../game/command.ts';
import { drafted, note } from '../game/recording.ts';
import type { Room } from '../game/room.ts';
import { archive } from './archive.ts';
import { type Board, hold, keep, show } from './board.ts';
import { affordable } from './costs.ts';
import { conclude } from './daily.ts';
import { repeatable, rested } from './pace.ts';
import { settle } from './settling.ts';

async function finish<G, P, T>(board: Board<G, P, T>, draft: Room<G>): Promise<void> {
  const before = board.room;
  await keep(board, draft);
  await conclude(board, before);
  show(board, null);
  await settle(board, before);
  await archive(board, before);
}

async function playBot<G, P, T>(board: Board<G, P, T>, seat: number): Promise<void> {
  const { rules } = board.kind;
  const address = board.sockets.someone();
  if (address !== null && !await affordable(board.env, `bots ${address}`)) return;
  const draft = drafted(board.room);
  const play = botPlay(rules, board.room, seat);
  apply(rules, draft, seat, { type: 'play', play }, () => true);
  note(draft, seat, play);
  await finish(board, draft);
}

async function proceed<G, P, T>(board: Board<G, P, T>): Promise<void> {
  const draft = rested(board.kind.rules, board.room);
  if (!repeatable(board.kind.rules, draft)) return finish(board, draft);
  hold(board, draft);
  show(board, null);
}

export async function advance<G, P, T>(board: Board<G, P, T>): Promise<void> {
  const { kind: { rules }, room } = board;
  if (room.game !== null && rules.rest(room.game) !== null) return proceed(board);
  const seat = botTurn(rules, room);
  if (seat !== null) await playBot(board, seat);
}
