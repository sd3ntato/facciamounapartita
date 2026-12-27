import { botTurn } from '../game/bots.ts';
import { gathered, type Guest } from '../game/gathering.ts';
import type { RoomCup, Size } from '../game/room.ts';
import { file } from './archive.ts';
import { type Board, keep, show } from './board.ts';
import { emptyRoom } from './keeping.ts';
import { playBot, proceed } from './robot.ts';

export async function woken<G, P, T>(board: Board<G, P, T>): Promise<void> {
  const { rules } = board.kind;
  if (board.room.game !== null && rules.rest(board.room.game) !== null) return proceed(board);
  const seat = botTurn(rules, board.room);
  if (seat !== null) return playBot(board, seat);
  if (await board.storage.getAlarm() !== null) return;
  await file(board);
  await board.storage.deleteAll();
  board.room = emptyRoom();
  board.sockets.closeAll();
}

export async function gather<G, P, T>(board: Board<G, P, T>, guests: readonly Guest[], size: Size, cup: RoomCup | null): Promise<string[]> {
  if (board.room.seats.length > 0) throw new Error('a gathered table is already taken');
  const room = gathered(board.kind.rules, guests, size, cup);
  await keep(board, room);
  return room.seats.map(seat => seat.token);
}

export async function conclude<G, P, T>(board: Board<G, P, T>): Promise<void> {
  const { kind: { rules }, room } = board;
  if (room.cup === null || room.game === null) return;
  if (rules.over(room.game) && rules.winners(room.game).length > 0) return;
  await keep(board, { ...room, cup: { ...room.cup, closed: true } });
  show(board, null);
}
