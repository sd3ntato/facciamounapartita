import { entry } from './errors.ts';
import type { Level } from './level.ts';
import type { Room, Seat } from './room.ts';
import type { Rules } from './rules.ts';

export type Hander = Level | 'person';

export interface Step {
  readonly seat: number;
  readonly by: Hander;
  readonly after: number;
  readonly play: unknown;
}

export interface Recording<Game> {
  readonly id: string;
  readonly at: number;
  readonly start: Game;
  readonly steps: readonly Step[];
}

export function handerOf({ level, covered }: Seat): Hander {
  return covered ? 'easy' : level ?? 'person';
}

export function record<G>(room: Room<G>, game: G, hands: string[]): void {
  if (room.game === game) return;
  room.hands = hands;
  room.game = game;
  room.recording = { id: crypto.randomUUID(), at: Date.now(), start: structuredClone(game), steps: [] };
}

export function note<G>(room: Room<G>, seat: number, play: unknown): void {
  const { recording } = room;
  if (recording === null) return;
  const step: Step = { seat, by: handerOf(entry(room.seats, seat, 'seat')), after: Date.now() - recording.at, play };
  room.recording = { ...recording, steps: [...recording.steps, step] };
}

export const TAKEN_BACK = 'taken back';
export const RELINQUISHED = 'relinquished';

export function handOver<G, P, T>(rules: Rules<G, P, T>, game: G): boolean {
  return rules.turn(game) === null && rules.rest(game) === null;
}

export function drafted<G>(room: Room<G>): Room<G> {
  return { ...structuredClone({ ...room, recording: null }), recording: room.recording };
}
