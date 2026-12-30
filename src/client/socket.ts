import { CLOSED_FOR_ROOM, type Command, type Cursor, type Message } from '../protocol.ts';
import { PONG } from '../queueing.ts';
import type { AnyTable } from '../views.ts';
import { onAway } from './away.ts';
import { keepBeating } from './beating.ts';
import { disconnected } from './studying.ts';

type Outgoing = Command | Cursor;

const CROWDED = 'troppe persone a questo tavolo, ricarica la pagina più tardi';
const OPENING = 10_000;
const DELAYS = [500, 1000, 2000, 4000, 8000];

export class Connection {
  private socket: WebSocket | null = null;
  private retrying: ReturnType<typeof setTimeout> | null = null;
  private failures = 0;
  private excluded = false;
  private readonly url: string;
  private readonly listen: (message: Message<AnyTable>) => void;
  private readonly greet: () => void;
  private readonly warn: (text: string, lasting: boolean) => void;

  constructor(url: string, listen: (message: Message<AnyTable>) => void, greet: () => void, warn: (text: string, lasting: boolean) => void) {
    this.url = url;
    this.listen = listen;
    this.greet = greet;
    this.warn = warn;
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.hurry(); });
    addEventListener('online', () => { this.hurry(); });
    onAway(() => { this.leave(); }, () => { this.comeBack(); });
  }

  open(): void {
    const socket = new WebSocket(this.url);
    const patience = setTimeout(() => { this.lose(socket); }, OPENING);
    socket.addEventListener('open', () => {
      clearTimeout(patience);
      this.failures = 0;
      keepBeating(socket, () => { this.lose(socket); });
      this.greet();
    });
    socket.addEventListener('message', event => {
      const text = String(event.data);
      if (text !== PONG && this.socket === socket) this.listen(JSON.parse(text) as Message<AnyTable>);
    });
    socket.addEventListener('close', ({ code }) => {
      if (this.socket !== socket) return;
      if (code !== CLOSED_FOR_ROOM) {
        this.lose(socket);
        return;
      }
      this.excluded = true;
      this.warn(CROWDED, true);
    });
    this.socket = socket;
  }

  close(): void {
    this.excluded = true;
    this.leave();
  }

  private leave(): void {
    if (this.retrying !== null) clearTimeout(this.retrying);
    this.retrying = null;
    const left = this.socket;
    this.socket = null;
    left?.close();
  }

  private comeBack(): void {
    if (this.socket === null && !this.excluded) this.open();
  }

  private lose(socket: WebSocket): void {
    if (this.socket !== socket) return;
    this.socket = null;
    socket.close();
    if (this.failures === 0) disconnected();
    const delay = DELAYS[Math.min(this.failures, DELAYS.length - 1)];
    this.failures += 1;
    this.warn('connessione persa, riprovo…', false);
    this.retrying = setTimeout(() => { this.retry(); }, delay);
  }

  private retry(): void {
    this.retrying = null;
    this.open();
  }

  private hurry(): void {
    if (this.retrying === null) return;
    clearTimeout(this.retrying);
    this.retry();
  }

  send(order: Outgoing): boolean {
    if (this.socket?.readyState !== WebSocket.OPEN) {
      this.warn(this.excluded ? CROWDED : 'non sei connesso, riprovo…', this.excluded);
      return false;
    }
    this.socket.send(JSON.stringify(order));
    return true;
  }

  offer(order: Outgoing): void {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(order));
  }
}
