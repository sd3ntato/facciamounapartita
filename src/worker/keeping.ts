import { botTurn } from '../game/bots.ts';
import { MAX_SEATS, type Room } from '../game/room.ts';

const KEY = 'room';
const IDLE = 7 * 24 * 60 * 60 * 1000;
const PACE = 900;

export function emptyRoom(): Room {
  return { size: MAX_SEATS, seats: [], game: null };
}

export async function load(storage: DurableObjectStorage): Promise<Room> {
  const room = { ...emptyRoom(), ...await storage.get<Room>(KEY) };
  if (room.game !== null) room.game.places = Object.values(room.game.places);
  room.seats = room.seats.map(seat => Object.assign({ bot: false, covered: false }, seat));
  return room;
}

export async function schedule(storage: DurableObjectStorage, room: Room): Promise<void> {
  const waiting = botTurn(room) === null ? null : await storage.getAlarm() ?? Infinity;
  await storage.setAlarm(waiting === null ? Date.now() + IDLE : Math.min(waiting, Date.now() + PACE));
}

export async function save(storage: DurableObjectStorage, room: Room): Promise<void> {
  await storage.put(KEY, room);
  await schedule(storage, room);
}
