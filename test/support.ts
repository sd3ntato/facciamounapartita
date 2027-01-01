import type { Suit } from '../src/game/french.ts';
import { botTurn as anyBotTurn } from '../src/game/bots.ts';
import { apply as applyAny, sit } from '../src/game/command.ts';
import type { Draft } from '../src/game/laid.ts';
import { cover as coverAny } from '../src/game/covering.ts';
import { type Shuffle, shuffledAs } from '../src/game/random.ts';
import type { Held, Room as AnyRoom } from '../src/game/room.ts';
import type { Tally } from '../src/game/rules.ts';
import { view as viewAny } from '../src/game/view.ts';
import type { Lobby, Move, Progress } from '../src/protocol.ts';
import type { Play } from '../src/scala40/moves.ts';
import { SCALA40 } from '../src/scala40/rules.ts';
import type { Game, Player } from '../src/scala40/state.ts';
import type { TableView } from '../src/scala40/table.ts';
import type { View as AnyView } from '../src/views.ts';

export type Room = AnyRoom<Game>;
export type View = AnyView<TableView>;

const SUIT_SIZE = 13;
const DECK_SIZE = 52;

export const SPADES: Suit = 0;
export const HEARTS: Suit = 1;
export const DIAMONDS: Suit = 2;
export const CLUBS: Suit = 3;
export const JOKER = 104;
export const OTHER_JOKER = 105;

export function card(rank: number, suit: Suit): number {
  return suit * SUIT_SIZE + rank - 1;
}

export function twin(rank: number, suit: Suit): number {
  return DECK_SIZE + card(rank, suit);
}

export function repeated(seed: string): Shuffle {
  let round = 0;
  return items => shuffledAs(items, `${seed} ${String(round += 1)}`);
}

export function seated(hand: number[], opened: boolean): Player {
  return { hand, opened, score: 0, out: false };
}

export function playingGame(players: Player[], stock: number[], discard: number[]): Game {
  return { players, quick: false, seed: '', dealer: players.length - 1, turn: 0, phase: 'play', stock, discard, melds: [], places: [], draft: [], taken: null, outcome: null, ready: [] };
}

export function filled(names: string[]): Room {
  const room: Room = { size: 4, quick: false, daily: null, cup: null, past: 0, seats: [], game: null, recording: null, hands: [] };
  for (const name of names) sit(room, null, { type: 'join', name, session: null }, null, () => true);
  return room;
}

function wrapped(move: Lobby | Progress | Play): Move<Play> {
  switch (move.type) {
    case 'bot': case 'leave': case 'dismiss': case 'size': case 'quick': case 'partner': case 'start': case 'next': return move;
    default: return { type: 'play', play: move };
  }
}

export function apply(room: Room, seat: number | null, move: Lobby | Progress | Play): void {
  applyAny(SCALA40, room, seat, wrapped(move), () => true);
}

export function view(room: Room, seat: number | null, online: ReadonlySet<number>): View {
  return viewAny(SCALA40, room, seat, online);
}

export function botTurn(room: Room): number | null {
  return anyBotTurn(SCALA40, room);
}

export function cover(room: Room, seat: number | null, held: Held): void {
  coverAny(SCALA40, room, seat, held);
}

export function tally(before: Room, after: Room): Tally[] {
  return SCALA40.tally(before, after);
}

export function grouped(groups: readonly (readonly number[])[]): Draft[] {
  return groups.map((cards, key) => ({ key, cards: [...cards], at: { x: 0.5, y: 0.5 } }));
}
