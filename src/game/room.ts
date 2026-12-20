import type { Move } from '../protocol.ts';
import { newGame, nextHand } from './deal.ts';
import { discard } from './discard.ts';
import { draw, take, undo } from './draw.ts';
import { present, refuse } from './errors.ts';
import { attach, swap } from './play.ts';
import { commit, place, stage } from './staging.ts';
import { token } from './random.ts';
import type { Game } from './state.ts';

export interface Seat {
  readonly name: string;
  readonly token: string;
}

export interface Room {
  seats: Seat[];
  game: Game | null;
}

export const MAX_SEATS = 6;
const MIN_PLAYERS = 2;

export function join(room: Room, name: string, secret: string | null): number {
  const returning = room.seats.findIndex(seat => seat.token === secret);
  if (secret !== null && returning >= 0) return returning;
  refuse(room.game !== null, 'la partita è già iniziata');
  refuse(room.seats.length >= MAX_SEATS, 'il tavolo è pieno');
  refuse(room.seats.some(seat => seat.name.toLowerCase() === name.toLowerCase()), 'quel nome è già al tavolo');
  room.seats.push({ name, token: token() });
  return room.seats.length - 1;
}

function play(game: Game, seat: number, move: Exclude<Move, { type: 'start' }>): Game {
  switch (move.type) {
    case 'draw': draw(game, seat); return game;
    case 'take': take(game, seat); return game;
    case 'undo': return undo(game, seat);
    case 'next': return nextHand(game);
    case 'attach': attach(game, seat, move.meld, move.cards); return game;
    case 'swap': swap(game, seat, move.meld, move.card); return game;
    case 'stage': stage(game, seat, move.groups); return game;
    case 'place': place(game, move.meld, move.at); return game;
    case 'discard': commit(game, seat); discard(game, seat, move.card); return game;
  }
}

export function perform(room: Room, seat: number, move: Move): void {
  if (move.type === 'start') {
    refuse(room.game !== null, 'la partita è già iniziata');
    refuse(room.seats.length < MIN_PLAYERS, `servono almeno ${String(MIN_PLAYERS)} giocatori`);
    room.game = newGame(room.seats.length);
    return;
  }
  room.game = play(present(room.game, 'la partita non è ancora iniziata'), seat, move);
}
