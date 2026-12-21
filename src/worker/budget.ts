export const CLOSED_FOR_FLOODING = 4008;
const WINDOW = 1000;
const PER_WINDOW = 60;

interface Spending {
  start: number;
  count: number;
}

const spent = new Map<string, Spending>();

export function overspent(address: string, now: number): boolean {
  const used = spent.get(address);
  if (used === undefined || now - used.start >= WINDOW) {
    spent.set(address, { start: now, count: 1 });
    return false;
  }
  used.count += 1;
  return used.count > PER_WINDOW;
}
