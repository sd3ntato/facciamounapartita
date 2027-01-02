import type { PlayerView } from '../../tarocchino/table.ts';
import { showBubble } from '../bubbles.ts';
import { listed } from '../listing.ts';
import { sound } from '../sounds.ts';
import { meldNames } from './naming.ts';

const READ = 5000;

interface Declaring {
  readonly players: readonly Pick<PlayerView, 'declared'>[];
  readonly outcome: unknown;
}

export function announce(old: Declaring | null, now: Declaring | null): void {
  if (old === null || now === null || old.outcome !== null) return;
  const said = now.players.flatMap(({ declared }, seat) => (declared === null || declared.points === 0 || old.players[seat]?.declared !== null ? [] : [{ seat, text: `${listed(meldNames(declared))}: +${String(declared.points)}` }]));
  if (said.length === 0) return;
  for (const { seat, text } of said) showBubble(seat, text, READ);
  sound(['word'], 0);
}
