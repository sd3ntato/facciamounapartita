import { addBot, freeName } from './bots.ts';
import { start } from './command.ts';
import { MIN_PLAYERS, type Room, type RoomCup, type Size } from './room.ts';
import type { Rules } from './rules.ts';
import { admit } from './seats.ts';

export interface Guest {
  readonly name: string;
  readonly account: string | null;
}

export interface Offer {
  readonly code: string;
  readonly until: number;
  readonly accepted: boolean;
}

export interface Ticket extends Guest {
  readonly size: Size;
  readonly since: number;
  readonly seen: number;
  readonly device: string;
  readonly playing: boolean;
  readonly offer: Offer | null;
}

const STALE = 150_000;

export function present(ticket: Ticket, now: number): boolean {
  return ticket.seen > now - STALE;
}

export function same(one: Pick<Ticket, 'device' | 'account'>, other: Pick<Ticket, 'device' | 'account'>): boolean {
  return one.device === other.device || (one.account !== null && one.account === other.account);
}

export function distinct<T extends Ticket>(tickets: readonly T[]): T[] {
  const chosen: T[] = [];
  for (const ticket of [...tickets].sort((a, b) => b.since - a.since)) if (!chosen.some(other => same(ticket, other))) chosen.push(ticket);
  return chosen.reverse();
}

export function companions<T extends Ticket>(tickets: readonly T[], size: Size): T[] | null {
  const chosen = distinct(tickets.filter(ticket => ticket.size === size && ticket.offer === null));
  return chosen.length >= MIN_PLAYERS ? chosen.slice(0, size) : null;
}

export function gathered<G, P, T>(rules: Rules<G, P, T>, guests: readonly Guest[], size: Size, cup: RoomCup | null): Room<G> {
  const room: Room<G> = { size, quick: true, daily: null, cup, past: 0, seats: [], game: null, recording: null, hands: [] };
  for (const guest of guests) admit(room, freeName(room, guest.name), guest.account, null);
  while (room.seats.length < size) addBot(room, 'easy');
  start(rules, room);
  return room;
}
