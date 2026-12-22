import { freeName } from './bots.ts';
import { start } from './command.ts';
import type { Room, Size } from './room.ts';
import type { Rules } from './rules.ts';
import { admit } from './seats.ts';

export interface Guest {
  readonly name: string;
  readonly account: string | null;
}

export interface Ticket extends Guest {
  readonly size: Size;
  readonly since: number;
  readonly seen: number;
  readonly device: string;
}

const STALE = 150_000;

export function present(ticket: Ticket, now: number): boolean {
  return ticket.seen > now - STALE;
}

function same(one: Ticket, other: Ticket): boolean {
  return one.device === other.device || (one.account !== null && one.account === other.account);
}

export function distinct<T extends Ticket>(tickets: readonly T[]): T[] {
  const chosen: T[] = [];
  for (const ticket of [...tickets].sort((a, b) => a.since - b.since)) if (!chosen.some(other => same(ticket, other))) chosen.push(ticket);
  return chosen;
}

export function companions<T extends Ticket>(tickets: readonly T[], size: Size): T[] | null {
  const chosen = distinct(tickets.filter(ticket => ticket.size === size));
  return chosen.length >= size ? chosen.slice(0, size) : null;
}

export function gathered<G, P, T>(rules: Rules<G, P, T>, guests: readonly Guest[], size: Size): Room<G> {
  const room: Room<G> = { size, quick: true, seats: [], game: null };
  for (const guest of guests) admit(room, freeName(room, guest.name), guest.account, false);
  start(rules, room);
  return room;
}
