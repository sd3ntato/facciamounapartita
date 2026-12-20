import type { Room } from '../game/room.ts';

const KEY = 'room';
const IDLE = 7 * 24 * 60 * 60 * 1000;

export function emptyRoom(): Room {
  return { seats: [], game: null };
}

export async function load(storage: DurableObjectStorage): Promise<Room> {
  return await storage.get<Room>(KEY) ?? emptyRoom();
}

export async function save(storage: DurableObjectStorage, room: Room): Promise<void> {
  await storage.put(KEY, room);
  await storage.setAlarm(Date.now() + IDLE);
}
