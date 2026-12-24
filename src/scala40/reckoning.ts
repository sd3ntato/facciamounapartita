import { type Ledger, record as recordHand } from '../game/ledger.ts';

export const LIMITS = [101, 201] as const;
export const FEWEST = 2;
export const MOST = 6;

export interface Loss {
  readonly points: number[];
  readonly back: number | null;
}

export interface Sheet extends Ledger<Loss> {
  readonly names: string[];
  limit: number;
}

export interface Standing {
  readonly totals: readonly number[];
  readonly out: readonly boolean[];
  readonly winners: readonly number[];
}

export function blankLoss(players: number): Loss {
  return { points: Array.from({ length: players }, () => 0), back: null };
}

export function blankSheet(players: number, limit: number): Sheet {
  return { names: Array.from({ length: players }, () => ''), limit, rounds: [], later: [], draft: blankLoss(players) };
}

export function isBlank({ points }: Loss): boolean {
  return points.every(lost => lost === 0);
}

function highestInside(totals: readonly number[], limit: number, player: number): number | null {
  const inside = totals.filter(total => total < limit);
  return (totals[player] ?? 0) < limit || inside.length < 2 ? null : Math.max(...inside);
}

export function progressOf({ names, limit, rounds }: Sheet): number[][] {
  const steps = [names.map(() => 0)];
  for (const { points, back } of rounds) {
    const before = steps.at(-1) ?? [];
    steps.push(before.map((total, player) => (player === back ? highestInside(before, limit, player) ?? total : total + (points[player] ?? 0))));
  }
  return steps;
}

function totalsOf(sheet: Sheet): number[] {
  return progressOf(sheet).at(-1) ?? [];
}

export function standingOf(sheet: Sheet): Standing {
  const totals = totalsOf(sheet);
  const out = totals.map(total => total >= sheet.limit);
  const inside = totals.filter((_, player) => out[player] === false);
  const best = Math.min(...(inside.length === 0 ? totals : inside));
  return { totals, out, winners: inside.length > 1 ? [] : totals.flatMap((total, player) => (total === best ? [player] : [])) };
}

export function canReturn(sheet: Sheet, player: number): boolean {
  return highestInside(totalsOf(sheet), sheet.limit, player) !== null;
}

export function giveBack(sheet: Sheet, player: number): void {
  if (!canReturn(sheet, player)) throw new Error(`player ${String(player)} cannot come back`);
  sheet.rounds.push({ ...blankLoss(sheet.names.length), back: player });
}

export function withdraw(sheet: Sheet): void {
  if (typeof sheet.rounds.at(-1)?.back !== 'number') throw new Error('nobody has just come back');
  sheet.rounds.pop();
}

export function record(sheet: Sheet): void {
  const blank = (): Loss => blankLoss(sheet.names.length);
  recordHand(sheet, isBlank, blank);
  while (sheet.draft.back !== null) {
    if (canReturn(sheet, sheet.draft.back)) sheet.rounds.push(sheet.draft);
    sheet.draft = sheet.later.pop() ?? blank();
  }
}

export function reopen(sheet: Sheet): void {
  if (sheet.rounds.every(({ back }) => back !== null)) throw new Error('there is no hand to correct');
  do {
    sheet.later.push(sheet.draft);
    sheet.draft = sheet.rounds.pop() ?? sheet.draft;
  } while (sheet.draft.back !== null);
}

export function seat(sheet: Sheet, players: number): void {
  if (players < FEWEST || players > MOST) throw new Error(`${String(players)} cannot play`);
  sheet.names.splice(players);
  while (sheet.names.length < players) sheet.names.push('');
  sheet.draft = { points: sheet.names.map((_, player) => sheet.draft.points[player] ?? 0), back: null };
}
