export interface Ledger<T> {
  readonly rounds: T[];
  readonly later: T[];
  draft: T;
}

export function isStarted<T>({ rounds, later }: Ledger<T>): boolean {
  return rounds.length > 0 || later.length > 0;
}

export function isDropped<T>({ later, draft }: Ledger<T>, isBlank: (round: T) => boolean): boolean {
  return later.length > 0 && isBlank(draft);
}

export function record<T>(ledger: Ledger<T>, isBlank: (round: T) => boolean, blank: () => T): void {
  if (!isDropped(ledger, isBlank)) ledger.rounds.push(ledger.draft);
  ledger.draft = ledger.later.pop() ?? blank();
}

export function reopen<T>(ledger: Ledger<T>): void {
  const last = ledger.rounds.pop();
  if (last === undefined) throw new Error('there is no round to correct');
  ledger.later.push(ledger.draft);
  ledger.draft = last;
}
