import { botTurn, followsBot } from '../game/bots.ts';
import { drafted, handOver } from '../game/recording.ts';
import type { Room } from '../game/room.ts';
import type { Rules } from '../game/rules.ts';

const PACE = 900;
const BETWEEN_BOTS = 2000;

export function pauseOf<G, P, T>(rules: Rules<G, P, T>, room: Room<G>): number | null {
  const rest = room.game === null ? null : rules.rest(room.game);
  if (rest !== null) return rest;
  const seat = botTurn(rules, room);
  if (seat === null) return null;
  return followsBot(rules, room, seat) ? BETWEEN_BOTS : PACE;
}

export function rested<G, P, T>(rules: Rules<G, P, T>, room: Room<G>): Room<G> {
  const draft = drafted(room);
  if (draft.game === null) throw new Error('nothing is resting on an empty table');
  draft.game = rules.proceed(draft.game);
  return draft;
}

export function repeatable<G, P, T>(rules: Rules<G, P, T>, { cup, game }: Room<G>): boolean {
  return cup === null && game !== null && !handOver(rules, game);
}

export function resumed<G, P, T>(rules: Rules<G, P, T>, room: Room<G>): Room<G> {
  if (room.game === null || rules.rest(room.game) === null) return room;
  const after = rested(rules, room);
  return repeatable(rules, after) ? resumed(rules, after) : room;
}
