let free = 0;

export function hold(length: number): void {
  free = performance.now() + length;
}

export function waiting(): number {
  return Math.max(0, free - performance.now());
}
