import { botTurn } from '../game/bots.ts';
import { gathered, type Guest } from '../game/gathering.ts';
import type { Size } from '../game/room.ts';
import { type Board, keep } from './board.ts';
import { emptyRoom } from './keeping.ts';
import { playBot } from './robot.ts';

export async function woken(board: Board): Promise<void> {
  const seat = botTurn(board.room);
  if (seat !== null) return playBot(board, seat);
  if (await board.storage.getAlarm() !== null) return;
  await board.storage.deleteAll();
  board.room = emptyRoom();
  board.sockets.closeAll();
}

export async function gather(board: Board, guests: readonly Guest[], size: Size): Promise<string[]> {
  if (board.room.seats.length > 0) throw new Error('a gathered table is already taken');
  const room = gathered(guests, size);
  await keep(board, room);
  return room.seats.map(seat => seat.token);
}
