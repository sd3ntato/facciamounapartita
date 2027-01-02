import type { Kind } from '../visiting.ts';

const ALIVE = 'alive';
const REPORTED: readonly Kind[] = ['opened', 'error'];
const OFTEN = 1000;

interface Report {
  readonly kind: Kind;
  readonly detail: string;
}

let last = -OFTEN;

function isReport(data: unknown): data is Report {
  return typeof data === 'object' && data !== null && 'kind' in data && 'detail' in data && typeof data.detail === 'string' && REPORTED.some(kind => kind === data.kind);
}

export function report(kind: Kind, detail: string): void {
  if (REPORTED.includes(kind)) parent.postMessage({ kind, detail } satisfies Report, location.origin);
}

export function reportAlive(): void {
  if (performance.now() - last < OFTEN) return;
  last = performance.now();
  parent.postMessage(ALIVE, location.origin);
}

export function hearReports(alive: () => void, told: (kind: Kind, detail: string) => void): void {
  addEventListener('message', ({ origin, data }: MessageEvent<unknown>) => {
    if (origin !== location.origin) return;
    if (data === ALIVE) alive();
    else if (isReport(data)) told(data.kind, data.detail);
  });
}
