import type { Play } from '../protocol.ts';
import { newGame, nextHand } from './deal.ts';
import { discard } from './discard.ts';
import { draw, take, undo } from './draw.ts';
import { present, refuse } from './errors.ts';
import { attach, swap } from './play.ts';
import { commit, open, place, stage } from './staging.ts';
import type { Game } from './state.ts';

export interface Seat {
  readonly name: string;
  readonly token: string;
  readonly account: string | null;
  readonly bot: boolean;
  readonly covered: boolean;
}

export const SIZES = [2, 4] as const;
export type Size = (typeof SIZES)[number];

export interface Room {
  size: Size;
  seats: Seat[];
  game: Game | null;
}

export const MAX_SEATS = 4;
const MIN_PLAYERS = 2;

export function automatic(seat: Seat): boolean {
  return seat.bot || seat.covered;
}

function play(game: Game, seat: number, move: Exclude<Play, { type: 'start' }>): Game {
  switch (move.type) {
    case 'draw': draw(game, seat); return game;
    case 'take': take(game, seat); return game;
    case 'undo': return undo(game, seat);
    case 'next': return nextHand(game);
    case 'attach': open(game, seat); attach(game, seat, move.meld, move.cards); return game;
    case 'swap': open(game, seat); swap(game, seat, move.meld, move.card); return game;
    case 'stage': stage(game, seat, move.groups); return game;
    case 'place': place(game, move.meld, move.at); return game;
    case 'discard': commit(game, seat); discard(game, seat, move.card); return game;
  }
}

export function perform(room: Room, seat: number, move: Play): void {
  if (move.type === 'start') {
    refuse(room.game !== null, 'la partita è già iniziata');
    refuse(room.seats.length < MIN_PLAYERS, `servono almeno ${String(MIN_PLAYERS)} giocatori`);
    room.game = newGame(room.seats.length);
    return;
  }
  if (move.type === 'next' && room.game?.phase === 'over') {
    room.game = null;
    return;
  }
  room.game = play(present(room.game, 'la partita non è ancora iniziata'), seat, move);
}
