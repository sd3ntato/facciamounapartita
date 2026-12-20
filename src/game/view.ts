import type { TableView, View } from '../protocol.ts';
import type { Room } from './room.ts';
import { winner } from './score.ts';
import type { Game } from './state.ts';
import { player } from './turns.ts';

function table(game: Game, seat: number | null): TableView {
  return {
    phase: game.phase,
    turn: game.turn,
    dealer: game.dealer,
    players: game.players.map(held => ({ cards: held.hand.length, score: held.score, opened: held.opened, out: held.out })),
    hand: seat === null ? null : player(game, seat).hand,
    melds: game.melds,
    places: game.places,
    draft: game.draft,
    discard: game.discard.at(-1) ?? null,
    stock: game.stock.length,
    taken: game.taken?.card ?? null,
    openedNow: game.openedNow,
    outcome: game.outcome,
    winner: winner(game),
  };
}

export function view(room: Room, seat: number | null, online: ReadonlySet<number>): View {
  return {
    you: seat,
    seats: room.seats.map((held, index) => ({ name: held.name, online: online.has(index) })),
    table: room.game === null ? null : table(room.game, seat),
  };
}
