import type { Ledger } from '../game/ledger.ts';
import { allied, leadersOf } from '../game/pairing.ts';
import { CLEAN, CLOSING, DIRTY, POTLESS, TARGET } from './score.ts';

export const HALF = 150;

export interface Tally {
  clean: number;
  half: number;
  dirty: number;
  laid: number;
  held: number;
  closed: boolean;
  potless: boolean;
}

export type Round = readonly [Tally, Tally];

export interface Sheet extends Ledger<Round> {
  readonly names: [string, string];
}

function blankTally(): Tally {
  return { clean: 0, half: 0, dirty: 0, laid: 0, held: 0, closed: false, potless: false };
}

export function blankRound(): Round {
  return [blankTally(), blankTally()];
}

export function blankSheet(names: [string, string]): Sheet {
  return { names, rounds: [], later: [], draft: blankRound() };
}

export function isBlank(round: Round): boolean {
  return round.every(tally => Object.values(tally).every(value => value === 0 || value === false));
}

export function worth({ clean, half, dirty, laid, held, closed, potless }: Tally): number {
  return clean * CLEAN + half * HALF + dirty * DIRTY + laid - held + (closed ? CLOSING : 0) - (potless ? POTLESS : 0);
}

export function totalsOf(rounds: readonly Round[]): number[] {
  return [0, 1].map(side => rounds.reduce((sum, round) => sum + round.reduce((own, tally, index) => (index === side ? worth(tally) : own), 0), 0));
}

export function winnerOf(rounds: readonly Round[]): number | null {
  const totals = totalsOf(rounds);
  return Math.max(...totals) >= TARGET ? leadersOf(totals, allied)[0] ?? null : null;
}
