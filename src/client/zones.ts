import type { Zone } from '../studying.ts';

export function zoneOf(target: Element): Zone {
  for (const zone of ['stock', 'pile', 'pots', 'hand'] as const) if (target.closest(`#${zone}`) !== null) return zone;
  if (target.closest('a, button') !== null) return 'buttons';
  return target.closest('#table') === null ? 'around' : 'table';
}
