export const CLOSED_FOR_FLOODING = 4008;
const WINDOW = 1000;
const PER_WINDOW = 60;

interface Spending {
  start: number;
  count: number;
}

export class Budget {
  private readonly spent = new Map<string, Spending>();

  overspent(address: string, now: number): boolean {
    const used = this.spent.get(address);
    if (used !== undefined && now - used.start < WINDOW) {
      used.count += 1;
      return used.count > PER_WINDOW;
    }
    for (const [key, old] of this.spent) if (now - old.start >= WINDOW) this.spent.delete(key);
    this.spent.set(address, { start: now, count: 1 });
    return false;
  }
}
