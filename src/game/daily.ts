import { addBot } from './bots.ts';
import { start } from './command.ts';
import { entry } from './errors.ts';
import type { Guest } from './gathering.ts';
import type { Bond } from './pairing.ts';
import type { Daily, Room } from './room.ts';
import type { Rules } from './rules.ts';
import { sizesAmong } from './seating.ts';
import { admit } from './seats.ts';

export const CHALLENGER = 0;

export interface Standing {
  readonly own: number;
  readonly other: number;
  readonly margin: number;
}

export function challenged<G, P, T>(rules: Rules<G, P, T>, guest: Guest, daily: Daily): Room<G> {
  const [size] = sizesAmong(rules.seats);
  if (size === undefined) throw new Error('no table fits this game');
  const room: Room<G> = { size, quick: false, daily, cup: null, past: 0, seats: [], game: null, recording: null };
  admit(room, guest.name, guest.account, null);
  while (room.seats.length < size) addBot(room, 'easy');
  start(rules, room);
  return room;
}

export function standing<G, P, T>(rules: Rules<G, P, T>, bond: Bond, game: G): Standing {
  const scores = rules.scores(game);
  const own = entry(scores, CHALLENGER, 'score');
  const others = scores.filter((_, seat) => !bond(CHALLENGER, seat, scores.length));
  const other = rules.fewest ? Math.min(...others) : Math.max(...others);
  return { own, other, margin: rules.fewest ? other - own : own - other };
}
