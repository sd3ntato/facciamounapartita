import { GameError, invalid } from '../game/errors.ts';
import { MAX_MESSAGE } from '../protocol.ts';
import { type Budget, CLOSED_FOR_FLOODING } from './budget.ts';
import { send } from './wire.ts';

export async function answering(budget: Budget, socket: WebSocket, message: string | ArrayBuffer, address: string, work: (text: string) => Promise<void>): Promise<void> {
  try {
    if (budget.overspent(address, Date.now())) {
      socket.close(CLOSED_FOR_FLOODING, 'troppi messaggi');
      return;
    }
    if (typeof message !== 'string' || message.length > MAX_MESSAGE) throw invalid();
    await work(message);
  } catch (error) {
    if (!(error instanceof GameError)) console.error(error);
    send(socket, { type: 'error', message: error instanceof GameError ? error.message : 'errore interno, riprova' });
  }
}
