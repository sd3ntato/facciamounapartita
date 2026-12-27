const DAY = 86_400_000;
const ROME = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' });
const CLOCK = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function dayOf(at: number): string {
  return ROME.format(at);
}

export function daysBefore(day: string, days: number): string {
  return new Date(Date.parse(day) - days * DAY).toISOString().slice(0, 10);
}

export interface Days {
  readonly from: string;
  readonly to: string;
}

export function daysAsked(asked: string, today: string): Days | null {
  if (asked === 'totale') return null;
  if (asked === 'oggi') return { from: today, to: today };
  if (asked === 'ieri') return { from: daysBefore(today, 1), to: daysBefore(today, 1) };
  const [, from, to] = /^(\d{4}-\d\d-\d\d)\.\.(\d{4}-\d\d-\d\d)$/u.exec(asked) ?? [];
  if (from === undefined || to === undefined || from > to) throw new Error(`there are no days ${asked}`);
  return { from, to };
}

export function clock(at: number): string {
  return CLOCK.format(at);
}

function minuteOf(at: number): number {
  const [hours, minutes] = clock(at).split(':').map(Number);
  if (hours === undefined || minutes === undefined) throw new Error('the clock has no minutes');
  return hours * 60 + minutes;
}

export function wallMinute(at: number): number {
  return Date.parse(dayOf(at)) / 60_000 + minuteOf(at);
}

export function longDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' });
}
