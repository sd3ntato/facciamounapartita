const MINUTE = 60_000;
const HOUR = 60;
const DAY = 24 * HOUR;
export const MOST_DAYS = 30;
const DATED = 3;
const MOST_TICKS = 7;
const DATE = new Intl.DateTimeFormat('it-IT', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const TIME = new Intl.DateTimeFormat('it-IT', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' });

interface Period {
  readonly name: string;
  readonly minutes: number;
  readonly slot: number;
  readonly tick: number;
}

export interface Span extends Period {
  readonly from: number;
}

export interface Moment {
  readonly minute: number;
  readonly weight: number;
}

const TODAY: Period = { name: 'oggi, ogni mezz’ora', minutes: DAY, slot: 30, tick: 6 * HOUR };
const CLOSER: readonly Period[] = [
  { name: 'ultime 12 ore, ogni 15 minuti', minutes: 12 * HOUR, slot: 15, tick: 3 * HOUR },
  { name: 'ultime 9 ore, ogni 15 minuti', minutes: 9 * HOUR, slot: 15, tick: 3 * HOUR },
  { name: 'ultime 6 ore, ogni 10 minuti', minutes: 6 * HOUR, slot: 10, tick: HOUR },
  { name: 'ultime 3 ore, ogni 5 minuti', minutes: 3 * HOUR, slot: 5, tick: HOUR },
  { name: 'ultime 2 ore, ogni 5 minuti', minutes: 2 * HOUR, slot: 5, tick: 30 },
  { name: 'ultima ora, minuto per minuto', minutes: HOUR, slot: 1, tick: 15 },
];
export const WIDEST = 1 - MOST_DAYS;
export const CLOSEST = CLOSER.length;

function hoursEach(days: number): number {
  if (days <= 3) return 1;
  if (days <= 7) return 3;
  return days <= 14 ? 6 : 12;
}

function lastDays(days: number): Period {
  const hours = hoursEach(days);
  return {
    name: `${days === 2 ? 'ieri e oggi' : `ultimi ${String(days)} giorni`}, ${hours === 1 ? 'ogni ora' : `ogni ${String(hours)} ore`}`,
    minutes: days * DAY,
    slot: hours * HOUR,
    tick: days < DATED ? 12 * HOUR : Math.ceil(days / MOST_TICKS) * DAY,
  };
}

function periodAt(zoom: number): Period {
  if (zoom === 0) return TODAY;
  if (zoom < 0) return lastDays(1 - zoom);
  const period = CLOSER[zoom - 1];
  if (period === undefined) throw new Error(`there is no zoom ${String(zoom)}`);
  return period;
}

export function spanAt(minute: number, zoom: number): Span {
  const period = periodAt(zoom);
  const unit = period.minutes < DAY ? period.slot : DAY;
  return { ...period, from: (Math.floor(minute / unit) + 1) * unit - period.minutes };
}

function dated({ minutes }: Span): boolean {
  return minutes >= DATED * DAY;
}

export function tickLabel(span: Span, index: number): string {
  return (dated(span) ? DATE : TIME).format((span.from + index * span.slot) * MINUTE);
}

export function slotLabel(span: Span, index: number): string {
  const start = (span.from + index * span.slot) * MINUTE;
  const times = `${TIME.format(start)}–${TIME.format(start + span.slot * MINUTE)}`;
  return dated(span) ? `${DATE.format(start)}, ${times}` : times;
}

export function slotted(span: Span, moments: readonly Moment[]): number[] {
  const slots = Array.from({ length: span.minutes / span.slot }, () => 0);
  for (const { minute, weight } of moments) {
    const slot = Math.floor((minute - span.from) / span.slot);
    const before = slots[slot];
    if (before !== undefined) slots[slot] = before + weight;
  }
  let sum = 0;
  return slots.map(value => {
    const before = Math.round(sum);
    sum += value;
    return Math.round(sum) - before;
  });
}
