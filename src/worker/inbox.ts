import type { Board } from './board.ts';
import { answering } from './answering.ts';
import { cover, play, seat } from './moves.ts';
import { command } from './parse.ts';

export function receive<G, P, T>(board: Board<G, P, T>, socket: WebSocket, message: string | ArrayBuffer, address: string): Promise<void> {
  return answering(board.budget, socket, message, address, async text => {
    const order = command(text, board.kind.parse);
    if (order.type === 'cursor') board.sockets.relay(socket, order.pointer, board.room);
    else if (order.type === 'talk') board.sockets.pass(socket, order.talk, board.room);
    else if (order.type === 'join' || order.type === 'resume') await seat(board, socket, order, address);
    else if (order.type === 'cover') await cover(board, socket, address);
    else await play(board, socket, order, address);
  });
}
