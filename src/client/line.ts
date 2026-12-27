import type { GameName } from '../game/rules.ts';
import { PONG, type QueueMessage, type QueueOrder } from '../queueing.ts';
import { keepBeating } from './beating.ts';
import { queueUrl } from './link.ts';

const RETRY = 3000;
const LONGEST = 48_000;

export interface Line {
  readonly send: (order: QueueOrder) => void;
  readonly close: () => void;
}

export type Heard = QueueMessage | { readonly type: 'lost' };

export function callQueue(game: GameName, order: () => QueueOrder, hear: (heard: Heard) => void): Line {
  let ended = false;
  let wait = RETRY;
  const open = (): WebSocket => {
    let gone = false;
    const opened = new WebSocket(queueUrl(game));
    const lost = (): void => {
      if (gone || ended) return;
      gone = true;
      opened.close();
      hear({ type: 'lost' });
      setTimeout(() => { if (!ended) socket = open(); }, wait);
      wait = Math.min(wait * 2, LONGEST);
    };
    opened.addEventListener('open', () => {
      wait = RETRY;
      keepBeating(opened, lost);
      opened.send(JSON.stringify(order()));
    });
    opened.addEventListener('message', event => {
      const text = String(event.data);
      if (text !== PONG && !gone && !ended) hear(JSON.parse(text) as QueueMessage);
    });
    opened.addEventListener('close', lost);
    return opened;
  };
  let socket = open();
  return {
    send: asked => { if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(asked)); },
    close: () => {
      ended = true;
      socket.close();
    },
  };
}
