import { GameError, invalid } from '../game/errors.ts';
import { MAX_MESSAGE } from '../protocol.ts';
import type { Board } from './board.ts';
import { CLOSED_FOR_FLOODING } from './budget.ts';
import { play, seat } from './moves.ts';
import { command } from './parse.ts';

export async function receive(board: Board, socket: WebSocket, message: string | ArrayBuffer, address: string): Promise<void> {
  try {
    if (board.budget.overspent(address, Date.now())) {
      socket.close(CLOSED_FOR_FLOODING, 'troppi messaggi');
      return;
    }
    if (typeof message !== 'string' || message.length > MAX_MESSAGE) throw invalid();
    const order = command(message);
    if (order.type === 'cursor') board.sockets.relay(socket, order.pointer, board.room);
    else if (order.type === 'join' || order.type === 'resume') await seat(board, socket, order, address);
    else await play(board, socket, order, address);
  } catch (error) {
    if (!(error instanceof GameError)) console.error(error);
    board.sockets.tell(socket, error instanceof GameError ? error.message : 'errore interno, riprova');
  }
}
