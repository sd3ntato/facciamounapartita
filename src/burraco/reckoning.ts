import { leadersOf } from '../game/pairing.ts';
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

export interface Sheet {
  readonly names: [string, string];
  readonly rounds: Round[];
  readonly later: Round[];
  draft: Round;
}

function blankTally(): Tally {
  return { clean: 0, half: 0, dirty: 0, laid: 0, held: 0, closed: false, potless: false };
}

function blankRound(): Round {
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
  return Math.max(...totals) >= TARGET ? leadersOf(totals)[0] ?? null : null;
}

export function isStarted({ rounds, later }: Sheet): boolean {
  return rounds.length > 0 || later.length > 0;
}

export function isDropped({ later, draft }: Sheet): boolean {
  return later.length > 0 && isBlank(draft);
}

export function record(sheet: Sheet): void {
  if (!isDropped(sheet)) sheet.rounds.push(sheet.draft);
  sheet.draft = sheet.later.pop() ?? blankRound();
}

export function reopen(sheet: Sheet): void {
  const last = sheet.rounds.pop();
  if (last === undefined) throw new Error('there is no round to correct');
  sheet.later.push(sheet.draft);
  sheet.draft = last;
}
