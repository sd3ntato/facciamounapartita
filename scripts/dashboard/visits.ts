import type { EventRow } from './rows.ts';

const PAUSE = 30 * 60_000;
const STEP = 10_000;
const LEAVING: readonly EventRow['kind'][] = ['seconds', 'depth'];

export function comebacks(events: readonly EventRow[]): Set<number> {
  const pages = new Map<string, number>();
  const left = new Map<string, number>();
  const found = new Set<number>();
  for (const { id, at, page, device, kind } of events) {
    const here = `${device} ${page}`;
    if (kind === 'returned' && at - (pages.get(here) ?? -Infinity) >= PAUSE && at - (left.get(device) ?? -Infinity) >= STEP) found.add(id);
    pages.set(here, at);
    if (LEAVING.includes(kind)) left.set(device, at);
  }
  return found;
}

export function stayed(earlier: readonly EventRow[], events: readonly EventRow[]): EventRow[] {
  const before = new Set(earlier.map(({ view }) => view));
  return [...new Map(events.filter(({ view, kind }) => before.has(view) && !LEAVING.includes(kind)).map(row => [row.view, row])).values()];
}
