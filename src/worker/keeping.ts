import { botTurn, followsBot } from '../game/bots.ts';
import { MAX_SEATS, type Room } from '../game/room.ts';
import type { Rules } from '../game/rules.ts';

const KEY = 'room';
const IDLE = 7 * 24 * 60 * 60 * 1000;
const PACE = 900;
const BETWEEN_BOTS = 2000;

export function emptyRoom<G>(): Room<G> {
  return { size: MAX_SEATS, quick: false, daily: null, cup: null, past: 0, seats: [], game: null };
}

export async function load<G>(storage: DurableObjectStorage): Promise<Room<G>> {
  const room = { ...emptyRoom<G>(), ...await storage.get<Room<G>>(KEY) };
  room.seats = room.seats.map(seat => Object.assign({ bot: false, covered: false, profile: null }, seat));
  return room;
}

function pause<G, P, T>(rules: Rules<G, P, T>, room: Room<G>): number | null {
  const rest = room.game === null ? null : rules.rest(room.game);
  if (rest !== null) return rest;
  const seat = botTurn(rules, room);
  if (seat === null) return null;
  return followsBot(rules, room, seat) ? BETWEEN_BOTS : PACE;
}

export async function schedule<G, P, T>(rules: Rules<G, P, T>, storage: DurableObjectStorage, room: Room<G>): Promise<void> {
  const wait = pause(rules, room);
  const due = wait === null ? Infinity : await storage.getAlarm() ?? Infinity;
  await storage.setAlarm(wait === null ? Date.now() + IDLE : Math.min(due, Date.now() + wait));
}

export async function lastSaved<G, P, T>(rules: Rules<G, P, T>, storage: DurableObjectStorage, room: Room<G>): Promise<number> {
  const alarm = await storage.getAlarm();
  if (alarm === null) return 0;
  return pause(rules, room) === null ? alarm - IDLE : Date.now();
}

export async function save<G, P, T>(rules: Rules<G, P, T>, storage: DurableObjectStorage, room: Room<G>): Promise<void> {
  await storage.put(KEY, room);
  await schedule(rules, storage, room);
}
