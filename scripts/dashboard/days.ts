const DAY = 86_400_000;
const ROME = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' });
const CLOCK = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function dayOf(at: number): string {
  return ROME.format(at);
}

export function daysBefore(day: string, days: number): string {
  return new Date(Date.parse(day) - days * DAY).toISOString().slice(0, 10);
}

export function clock(at: number): string {
  return CLOCK.format(at);
}

export function minuteOf(at: number): number {
  const [hours, minutes] = clock(at).split(':').map(Number);
  if (hours === undefined || minutes === undefined) throw new Error('the clock has no minutes');
  return hours * 60 + minutes;
}

export function wallMinute(at: number): number {
  return Date.parse(dayOf(at)) / 60_000 + minuteOf(at);
}
