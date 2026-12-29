import { COMMON, same } from '../game/common.ts';
import { foreseen } from '../game/foresight.ts';
import { lowestWins } from '../game/kin.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import { sightOf } from './foresee.ts';
import type { Play } from './moves.ts';
import { collect, perform } from './play.ts';
import type { Game, TressetteName } from './state.ts';
import { type TableView, tableView } from './table.ts';

export const TAKEN = 2000;

function rulesOf(name: TressetteName): Rules<Game, Play, TableView> {
  const sight = sightOf(name);
  const rules: Rules<Game, Play, TableView> = {
    ...COMMON,
    begin: newGame,
    play: (game, seat, move) => perform(game, seat, move, name),
    next: nextHand,
    again: rematch,
    active: () => true,
    turn: game => (game.phase === 'play' ? game.turn : null),
    opening: () => false,
    rest: game => (game.phase === 'taken' ? TAKEN : null),
    proceed: game => collect(game, name),
    relinquish: same,
    decide,
    ponder: (game, seat) => foreseen(rules, sight, game, seat),
    table: (game, seat) => tableView(game, seat, name),
    scores: game => game.players.map(({ score }) => score),
    fewest: lowestWins(name),
    seats: seatsOf(name),
    winners: winnersOf,
    tally: tallyOver<Game>(winnersOf),
  };
  return rules;
}

export const TRESSETTE = rulesOf('tressette');
export const PERDERE = rulesOf('tressette-a-perdere');
