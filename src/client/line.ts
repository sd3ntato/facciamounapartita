import type { GameName } from '../game/rules.ts';
import { PONG, type QueueMessage, type QueueOrder } from '../queueing.ts';
import { onAway } from './away.ts';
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
  let socket: WebSocket | null = null;
  let retrying: ReturnType<typeof setTimeout> | undefined;
  const open = (): void => {
    const opened = new WebSocket(queueUrl(game));
    const lost = (): void => {
      if (socket !== opened) return;
      socket = null;
      opened.close();
      hear({ type: 'lost' });
      if (ended) return;
      retrying = setTimeout(open, wait);
      wait = Math.min(wait * 2, LONGEST);
    };
    opened.addEventListener('open', () => {
      if (socket !== opened) return;
      wait = RETRY;
      keepBeating(opened, lost);
      opened.send(JSON.stringify(order()));
    });
    opened.addEventListener('message', event => {
      const text = String(event.data);
      if (text !== PONG && socket === opened) hear(JSON.parse(text) as QueueMessage);
    });
    opened.addEventListener('close', lost);
    socket = opened;
  };
  const hangUp = (): void => {
    clearTimeout(retrying);
    const left = socket;
    socket = null;
    left?.close();
  };
  const forget = onAway(hangUp, open);
  open();
  return {
    send: asked => { if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(asked)); },
    close: () => {
      ended = true;
      forget();
      hangUp();
    },
  };
}
