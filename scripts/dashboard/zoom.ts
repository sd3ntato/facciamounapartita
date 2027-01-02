const MINUTE = 60_000;
const HOUR = 60;
const DAY = 24 * HOUR;
const DATE = new Intl.DateTimeFormat('it-IT', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const TIME = new Intl.DateTimeFormat('it-IT', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' });

interface Width {
  readonly name: string;
  readonly slot: number;
}

export interface Span extends Width {
  readonly from: number;
  readonly count: number;
}

export interface Moment {
  readonly minute: number;
  readonly weight: number;
}

const WIDTHS: readonly Width[] = [
  { name: 'un giorno', slot: DAY },
  { name: '12 ore', slot: 12 * HOUR },
  { name: '6 ore', slot: 6 * HOUR },
  { name: '3 ore', slot: 3 * HOUR },
  { name: '2 ore', slot: 2 * HOUR },
  { name: 'un’ora', slot: HOUR },
  { name: '30 minuti', slot: 30 },
  { name: '15 minuti', slot: 15 },
  { name: '10 minuti', slot: 10 },
  { name: '5 minuti', slot: 5 },
  { name: 'un minuto', slot: 1 },
];
const TICKS = [5, 10, 15, 30, HOUR, 2 * HOUR, 3 * HOUR, 6 * HOUR, 12 * HOUR, DAY, 2 * DAY, 7 * DAY, 14 * DAY, 28 * DAY];
export const WIDEST = 0;
export const CLOSEST = WIDTHS.length - 1;

export function spanAt(first: number, last: number, zoom: number): Span {
  const width = WIDTHS[zoom];
  if (width === undefined) throw new Error(`there is no zoom ${String(zoom)}`);
  const from = Math.floor(first / DAY) * DAY;
  return { ...width, from, count: Math.floor((last - from) / width.slot) + 1 };
}

export function tickEvery({ slot }: Span, fewest: number): number {
  const tick = TICKS.find(minutes => minutes % slot === 0 && minutes / slot >= fewest);
  if (tick === undefined) throw new Error(`no tick is ${String(fewest)} bars long`);
  return tick / slot;
}

export function tickLabel({ from, slot }: Span, index: number): string {
  const minute = from + index * slot;
  if (minute % DAY === 0) return DATE.format(minute * MINUTE);
  const time = TIME.format(minute * MINUTE);
  return slot < HOUR ? `${DATE.format(minute * MINUTE)}, ${time}` : time;
}

export function slotLabel({ from, slot }: Pick<Span, 'from' | 'slot'>, index: number): string {
  const start = (from + index * slot) * MINUTE;
  return slot === DAY ? DATE.format(start) : `${DATE.format(start)}, ${TIME.format(start)}–${TIME.format(start + slot * MINUTE)}`;
}

export function slotted(span: Span, moments: readonly Moment[]): number[] {
  const slots = Array.from({ length: span.count }, () => 0);
  for (const { minute, weight } of moments) {
    const slot = Math.floor((minute - span.from) / span.slot);
    const before = slots[slot];
    if (before === undefined) throw new Error(`minute ${String(minute)} is outside the chart`);
    slots[slot] = before + weight;
  }
  let sum = 0;
  return slots.map(value => {
    const before = Math.round(sum);
    sum += value;
    return Math.round(sum) - before;
  });
}
