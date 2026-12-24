import { type Ledger, reopen as reopenLast } from '../game/ledger.ts';

export const LIMITS = [101, 201] as const;
export const FEWEST = 2;
export const MOST = 6;

export interface Loss {
  readonly points: number[];
  readonly back: boolean;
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
  return { points: Array.from({ length: players }, () => 0), back: false };
}

export function blankSheet(players: number, limit: number): Sheet {
  return { names: Array.from({ length: players }, () => ''), limit, rounds: [], later: [], draft: blankLoss(players) };
}

export function isBlank({ points }: Loss): boolean {
  return points.every(lost => lost === 0);
}

export function standingOf({ names, limit, rounds }: Sheet): Standing {
  const totals = names.map((_, player) => rounds.reduce((sum, { points }) => sum + (points[player] ?? 0), 0));
  const out = totals.map(total => total >= limit);
  const inside = totals.filter((_, player) => out[player] === false);
  const best = Math.min(...(inside.length === 0 ? totals : inside));
  return { totals, out, winners: inside.length > 1 ? [] : totals.flatMap((total, player) => (total === best ? [player] : [])) };
}

export function canReturn(sheet: Sheet, player: number): boolean {
  const { out } = standingOf(sheet);
  return out[player] === true && out.filter(gone => !gone).length > 1;
}

export function giveBack(sheet: Sheet, player: number): void {
  if (!canReturn(sheet, player)) throw new Error(`player ${String(player)} cannot come back`);
  const { totals, out } = standingOf(sheet);
  const highest = Math.max(...totals.filter((_, other) => out[other] === false));
  sheet.rounds.push({ points: totals.map((total, other) => (other === player ? highest - total : 0)), back: true });
}

export function reopen(sheet: Sheet): void {
  if (sheet.rounds.at(-1)?.back === true) sheet.rounds.pop();
  else reopenLast(sheet);
}

export function seat(sheet: Sheet, players: number): void {
  if (players < FEWEST || players > MOST) throw new Error(`${String(players)} cannot play`);
  sheet.names.splice(players);
  while (sheet.names.length < players) sheet.names.push('');
  sheet.draft = blankLoss(players);
}
