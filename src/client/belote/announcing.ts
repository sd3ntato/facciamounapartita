import { royal } from '../../belote/play.ts';
import type { TableView } from '../../belote/table.ts';
import { suitName } from '../../game/french.ts';
import { showBubble } from '../bubbles.ts';
import { sound } from '../sounds.ts';
import { meldName } from './naming.ts';

const READ = 4000;

interface Said {
  readonly seat: number;
  readonly text: string;
}

function declared(old: TableView, { declared: melds }: TableView): Said[] {
  if (old.declared.length > 0) return [];
  const seats = [...new Set(melds.map(({ seat }) => seat))];
  return seats.map(seat => ({ seat, text: melds.filter(meld => meld.seat === seat).map(meld => `${meldName(meld)}: +${String(meld.points)}`).join(', ') }));
}

function paired(old: TableView, { trick, trump, belote }: TableView): Said[] {
  const last = trick.at(-1);
  if (last === undefined || trump === null || last.seat !== belote || trick.length === old.trick.length || !royal(last.card, trump)) return [];
  return [{ seat: last.seat, text: old.belote === null ? 'belote' : 'rebelote: +20' }];
}

export function announce(old: TableView | null, now: TableView | null): void {
  if (old === null || now === null || old.outcome !== null) return;
  const { bidder, trump, passes } = now;
  const said = old.phase === 'accept' && now.phase === 'accept' && passes > old.passes
    ? [{ seat: old.turn, text: 'passo' }]
    : old.trump === null && trump !== null && bidder !== null ? [{ seat: bidder, text: `prendo: ${suitName(trump)}` }] : [...declared(old, now), ...paired(old, now)];
  if (said.length === 0) return;
  for (const { seat, text } of said) showBubble(seat, text, READ);
  sound(['word'], 0);
}
