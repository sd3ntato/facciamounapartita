import type { View } from '../views.ts';

let broken = true;

export function breakContinuity(): void {
  broken = true;
}

export function previous(view: View | null): View | null {
  const kept = broken ? null : view;
  broken = false;
  return kept;
}
