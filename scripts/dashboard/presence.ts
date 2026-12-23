import type { EventRow, PlayRow, Rows } from './rows.ts';

const RECENT = 120_000;
const TOGETHER = 3000;
const LEAVING: readonly EventRow['kind'][] = ['seconds', 'depth'];
const ARRIVING: readonly EventRow['kind'][] = ['entered', 'moved', 'returned'];

export interface Presence {
  readonly page: string;
  readonly play: PlayRow | null;
  readonly seeking: boolean;
}

type Sign = Pick<EventRow, 'at' | 'view' | 'page'>;

function latest<Row extends Sign>(signs: readonly Row[]): Map<string, Row> {
  const last = new Map<string, Row>();
  for (const sign of signs) if (sign.at >= (last.get(sign.view)?.at ?? -Infinity)) last.set(sign.view, sign);
  return last;
}

function seekers(events: readonly EventRow[]): Set<string> {
  const started = new Map<string, number>();
  for (const { at, view, kind, detail } of events) {
    if (kind === 'seeking' && detail === 'start') started.set(view, at);
    else if (kind === 'seeking' || kind === 'found') started.delete(view);
    else if (ARRIVING.includes(kind) && at - (started.get(view) ?? at) > TOGETHER) started.delete(view);
  }
  return new Set(started.keys());
}

export function present({ events, plays }: Pick<Rows, 'events' | 'plays'>, now: number): Presence[] {
  const recent = events.filter(({ at }) => now - at < RECENT);
  const playing = latest(plays.filter(({ at }) => now - at < RECENT));
  const left = latest(recent.filter(({ kind }) => LEAVING.includes(kind)));
  const arrived = latest(recent.filter(({ kind }) => ARRIVING.includes(kind)));
  const signs = latest<Sign>([...recent.filter(({ kind }) => !LEAVING.includes(kind)), ...playing.values()]);
  const seeking = seekers(events);
  return [...signs.values()]
    .filter(({ view, at }) => {
      const leaving = left.get(view)?.at ?? -Infinity;
      return at > leaving + TOGETHER || (arrived.get(view)?.at ?? -Infinity) >= leaving;
    })
    .map(({ view, page }) => {
      const play = playing.get(view);
      return { page, play: play?.ended === 0 && play.page === page ? play : null, seeking: seeking.has(view) };
    });
}
