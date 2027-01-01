import type { Room, Size } from '../game/room.ts';

const KEY = 'room';
const IDLE = 7 * 24 * 60 * 60 * 1000;
const SLACK = 24 * 60 * 60 * 1000;

export function emptyRoom<G>(size: Size): Room<G> {
  return { size, quick: false, daily: null, cup: null, past: 0, seats: [], game: null, recording: null, hands: [] };
}

export async function load<G>(storage: DurableObjectStorage, size: Size): Promise<Room<G>> {
  const room = { ...emptyRoom<G>(size), ...await storage.get<Room<G>>(KEY) };
  room.seats = room.seats.map(seat => Object.assign({ bot: false, covered: false, profile: null, level: seat.bot ? 'easy' : null }, seat));
  return room.recording === null ? { ...room, past: 0 } : room;
}

export async function clearWhenIdle(storage: DurableObjectStorage): Promise<void> {
  const now = Date.now();
  const due = await storage.getAlarm();
  if (due === null || due <= now + IDLE - SLACK) await storage.setAlarm(now + IDLE);
}

export async function save<G>(storage: DurableObjectStorage, room: Room<G>): Promise<void> {
  await storage.put(KEY, room);
  await clearWhenIdle(storage);
}
