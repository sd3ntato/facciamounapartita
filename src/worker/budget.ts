export const CLOSED_FOR_FLOODING = 4008;

export interface Allowance {
  readonly window: number;
  readonly messages: number;
}

export const MESSAGES: Allowance = { window: 1000, messages: 60 };
export const TALKS: Allowance = { window: 5000, messages: 8 };

interface Spending {
  start: number;
  count: number;
}

export class Budget {
  private readonly spent = new Map<string, Spending>();
  private readonly allowance: Allowance;

  constructor(allowance: Allowance) {
    this.allowance = allowance;
  }

  overspent(address: string, now: number): boolean {
    const { window, messages } = this.allowance;
    const used = this.spent.get(address);
    if (used !== undefined && now - used.start < window) {
      used.count += 1;
      return used.count > messages;
    }
    for (const [key, old] of this.spent) if (now - old.start >= window) this.spent.delete(key);
    this.spent.set(address, { start: now, count: 1 });
    return false;
  }
}
