import type { Draft } from '../../game/laid.ts';

let awaited: readonly string[] = [];

function told(groups: readonly Draft[]): string {
  return groups.map(({ key, cards, at }) => `${String(key)}:${cards.join()}@${String(at.x)},${String(at.y)}`).join(' ');
}

export function awaitDraft(groups: readonly Draft[]): void {
  awaited = [...awaited, told(groups)];
}

export function answered(draft: readonly Draft[]): void {
  awaited = [told(draft)];
}

export function overtaken(draft: readonly Draft[]): boolean {
  const at = awaited.indexOf(told(draft));
  if (at < 0) return false;
  awaited = awaited.slice(at);
  return awaited.length > 1;
}
