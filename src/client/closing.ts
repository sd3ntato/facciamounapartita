import type { Cue } from './cue.ts';

interface Ending {
  readonly outcome: object | null;
}

type Turn<T> = (table: T) => { readonly turn: number | null };

export function closing<T extends Ending>(look: Turn<T>, old: T | null, now: T | null, you: number | null): Cue[] {
  if (now === null) return [];
  const { turn } = look(now);
  const found: Cue[] = [];
  if (turn !== null && turn === you && (old === null || look(old).turn !== you)) found.push('turn');
  if (old?.outcome === null && now.outcome !== null) found.push('end');
  return found;
}
