import type { Command, Cursor, Message } from '../protocol.ts';
import type { AnyTable } from '../views.ts';

type Outgoing = Command | Cursor;

const DELAYS = [500, 1000, 2000, 4000, 8000];

export class Connection {
  private socket: WebSocket | null = null;
  private failures = 0;
  private readonly url: string;
  private readonly listen: (message: Message<AnyTable>) => void;
  private readonly greet: () => void;
  private readonly warn: (text: string) => void;

  constructor(url: string, listen: (message: Message<AnyTable>) => void, greet: () => void, warn: (text: string) => void) {
    this.url = url;
    this.listen = listen;
    this.greet = greet;
    this.warn = warn;
  }

  open(): void {
    const socket = new WebSocket(this.url);
    socket.addEventListener('open', () => {
      this.failures = 0;
      this.greet();
    });
    socket.addEventListener('message', event => {
      this.listen(JSON.parse(String(event.data)) as Message<AnyTable>);
    });
    socket.addEventListener('close', () => {
      const delay = DELAYS[Math.min(this.failures, DELAYS.length - 1)];
      this.failures += 1;
      this.warn('connessione persa, riprovo…');
      setTimeout(() => { this.open(); }, delay);
    });
    this.socket = socket;
  }

  send(order: Outgoing): boolean {
    if (this.socket?.readyState !== WebSocket.OPEN) {
      this.warn('non sei connesso, riprovo…');
      return false;
    }
    this.socket.send(JSON.stringify(order));
    return true;
  }

  offer(order: Outgoing): void {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(order));
  }
}
