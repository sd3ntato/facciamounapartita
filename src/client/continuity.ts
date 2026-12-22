import type { AnyView } from '../views.ts';

let broken = true;

export function breakContinuity(): void {
  broken = true;
}

export function previous(view: AnyView | null): AnyView | null {
  const kept = broken ? null : view;
  broken = false;
  return kept;
}
