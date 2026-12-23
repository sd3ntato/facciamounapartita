import type { EventRow, PlayRow, Rows } from './rows.ts';

const RECENT = 120_000;
const TOGETHER = 3000;
const LEAVING: readonly EventRow['kind'][] = ['seconds', 'depth'];

export interface Presence {
  readonly page: string;
  readonly play: PlayRow | null;
  readonly seeking: boolean;
}

const STOPPING: readonly string[] = ['unseek', 'back', 'leave'];

type Sign = Pick<EventRow, 'at' | 'view' | 'page'>;

function latest(signs: readonly Sign[]): Map<string, Sign> {
  const last = new Map<string, Sign>();
  for (const sign of signs) if (sign.at >= (last.get(sign.view)?.at ?? 0)) last.set(sign.view, sign);
  return last;
}

function seekers(events: readonly EventRow[]): Set<string> {
  const found = new Set<string>();
  for (const { view, kind, detail } of events) {
    if (kind === 'opened' && detail.startsWith('search')) found.add(view);
    else if (kind === 'opened' || kind === 'found' || (kind === 'click' && STOPPING.includes(detail))) found.delete(view);
  }
  return found;
}

export function present({ events, plays }: Pick<Rows, 'events' | 'plays'>, now: number): Presence[] {
  const recent = events.filter(({ at }) => now - at < RECENT);
  const playing = plays.filter(({ at }) => now - at < RECENT);
  const left = latest(recent.filter(({ kind }) => LEAVING.includes(kind)));
  const signs = latest([...recent.filter(({ kind }) => !LEAVING.includes(kind)), ...playing]);
  const seeking = seekers(events);
  return [...signs.values()]
    .filter(({ view, at }) => at > (left.get(view)?.at ?? -Infinity) + TOGETHER)
    .map(({ view, page }) => ({ page, play: playing.filter(play => play.view === view && play.ended === 0).sort((a, b) => b.at - a.at)[0] ?? null, seeking: seeking.has(view) }));
}
