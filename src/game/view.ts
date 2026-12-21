import type { TableView, View } from '../views.ts';
import { automatic, type Room } from './room.ts';
import { winner } from './score.ts';
import type { Game } from './state.ts';
import { player } from './turns.ts';

export function tableView(game: Game, seat: number | null): TableView {
  return {
    phase: game.phase,
    turn: game.turn,
    players: game.players.map(held => ({ cards: held.hand.length, score: held.score, opened: held.opened, out: held.out })),
    hand: seat === null ? null : player(game, seat).hand,
    melds: game.melds,
    places: game.places,
    draft: game.draft,
    discard: game.discard.at(-1) ?? null,
    beneath: game.discard.at(-2) ?? null,
    stock: game.stock.length,
    taken: game.taken?.card ?? null,
    outcome: game.outcome,
    winner: winner(game),
  };
}

export function view(room: Room, seat: number | null, online: ReadonlySet<number>): View {
  return {
    you: seat,
    size: room.size,
    seats: room.seats.map((held, index) => ({ name: held.covered ? `${held.name} (bot)` : held.name, online: automatic(held) || online.has(index), bot: automatic(held) })),
    table: room.game === null ? null : tableView(room.game, seat),
  };
}
