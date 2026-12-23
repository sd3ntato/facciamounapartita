const ALERT = 60_000;

let touched = performance.now();

function touch(): void {
  touched = performance.now();
}

export function attentive(): boolean {
  return !document.hidden && performance.now() - touched < ALERT;
}

export function wireAttention(): void {
  for (const kind of ['pointerdown', 'pointermove', 'keydown'] as const) addEventListener(kind, touch, { capture: true, passive: true });
}
