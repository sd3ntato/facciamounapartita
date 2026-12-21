const WINDOW = 1000;
const PER_WINDOW = 40;

interface Spending {
  start: number;
  count: number;
}

const spent = new WeakMap<WebSocket, Spending>();

export function overspent(socket: WebSocket, now: number): boolean {
  const used = spent.get(socket);
  if (used === undefined || now - used.start >= WINDOW) {
    spent.set(socket, { start: now, count: 1 });
    return false;
  }
  used.count += 1;
  return used.count > PER_WINDOW;
}
