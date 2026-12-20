import type { Inbound, Message } from '../protocol.ts';

const DELAYS = [500, 1000, 2000, 4000, 8000];

export class Connection {
  private socket: WebSocket | null = null;
  private failures = 0;
  private readonly url: string;
  private readonly listen: (message: Message) => void;
  private readonly greet: () => void;

  constructor(url: string, listen: (message: Message) => void, greet: () => void) {
    this.url = url;
    this.listen = listen;
    this.greet = greet;
  }

  open(): void {
    const socket = new WebSocket(this.url);
    socket.addEventListener('open', () => {
      this.failures = 0;
      this.greet();
    });
    socket.addEventListener('message', event => {
      this.listen(JSON.parse(String(event.data)) as Message);
    });
    socket.addEventListener('close', () => {
      const delay = DELAYS[Math.min(this.failures, DELAYS.length - 1)];
      this.failures += 1;
      this.listen({ type: 'error', message: 'connessione persa, riprovo…' });
      setTimeout(() => { this.open(); }, delay);
    });
    this.socket = socket;
  }

  send(order: Inbound): void {
    if (this.socket?.readyState !== WebSocket.OPEN) {
      this.listen({ type: 'error', message: 'non sei connesso, riprovo…' });
      return;
    }
    this.socket.send(JSON.stringify(order));
  }

  offer(order: Inbound): void {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(order));
  }
}
