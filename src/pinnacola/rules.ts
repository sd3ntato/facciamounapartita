import { COMMON, same } from '../game/common.ts';
import { laidTurn } from '../game/laid.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { perform } from './play.ts';
import { scoresOf } from './score.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';
import { PINELLA, PINNACOLA, type Variant } from './variant.ts';

function rulesFor(variant: Variant): Rules<Game, Play, TableView> {
  return {
    ...COMMON,
    begin: (seats, quick, shuffle) => newGame(variant, seats, quick, shuffle),
    play: (game, seat, move) => perform(variant, game, seat, move),
    next: (game, shuffle) => nextHand(variant, game, shuffle),
    again: (game, shuffle) => rematch(variant, game, shuffle),
    active: () => true,
    turn: laidTurn,
    opening: game => game.phase === 'draw',
    rest: () => null,
    proceed: same,
    relinquish: game => ({ ...game.before ?? game, draft: [] }),
    decide: (table, seat, watching) => decide(variant, table, seat, watching),
    ponder: null,
    table: (game, seat) => tableView(variant, game, seat),
    scores: scoresOf,
    fewest: false,
    seats: seatsOf(variant.name),
    winners: winnersOf,
    tally: tallyOver<Game>(winnersOf),
  };
}

export const PINNACOLA_RULES = rulesFor(PINNACOLA);
export const PINELLA_RULES = rulesFor(PINELLA);
