import type { Talk } from '../talk.ts';
import type { Board } from './board.ts';
import { answering } from './answering.ts';
import { challenge, sign } from './daily.ts';
import { cover, play, seat } from './moves.ts';
import { command } from './parse.ts';
import { review } from './reviewing.ts';
import { rewind } from './rewinding.ts';
import { seatOf } from './wire.ts';

function say<G, P, T>(board: Board<G, P, T>, socket: WebSocket, talk: Talk): void {
  const seat = seatOf(socket, board.room.seats);
  if (seat !== null && !board.talks.overspent(String(seat), Date.now())) board.sockets.pass(seat, talk, board.room);
}

export function receive<G, P, T>(board: Board<G, P, T>, socket: WebSocket, message: string | ArrayBuffer, address: string): Promise<void> {
  return answering(board.budget, socket, message, address, async text => {
    const order = command(text, board.kind.parse);
    if (order.type === 'cursor') board.sockets.relay(socket, order.pointer, board.room);
    else if (order.type === 'talk') say(board, socket, order.talk);
    else if (order.type === 'join' || order.type === 'resume') await seat(board, socket, order, address);
    else if (order.type === 'daily') await challenge(board, socket, order, address);
    else if (order.type === 'sign') await sign(board, socket, order, address);
    else if (order.type === 'cover') await cover(board, socket, address);
    else if (order.type === 'review') await review(board, socket);
    else if (order.type === 'rewind') await rewind(board, socket, address);
    else await play(board, socket, order, address);
  });
}
