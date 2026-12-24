const DAY = 86_400_000;
const WEEK = 7;

export const RETURNS = ['new', 'today', 'yesterday', 'week', 'longer'] as const;
export type Return = (typeof RETURNS)[number];

export function returning(last: string | null, today: string): Return {
  if (last === null) return 'new';
  const days = Math.round((Date.parse(today) - Date.parse(last)) / DAY);
  if (Number.isNaN(days)) throw new Error(`${last} is not a day`);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return days <= WEEK ? 'week' : 'longer';
}
