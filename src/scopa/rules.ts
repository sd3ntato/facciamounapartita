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
import { perform, proceed } from './play.ts';
import type { Game, Phase, ScopaName } from './state.ts';
import { type TableView, tableView } from './table.ts';

const RESTS: Readonly<Record<Phase, number | null>> = { play: null, called: 2800, taken: 1500, scored: null, over: null };

function rulesOf(name: ScopaName): Rules<Game, Play, TableView> {
  const sight = sightOf(name);
  const rules: Rules<Game, Play, TableView> = {
    ...COMMON,
    begin: (seats, quick, shuffle) => newGame(seats, quick, shuffle, name),
    play: (game, seat, move) => perform(game, seat, move, name),
    next: (game, shuffle) => nextHand(game, shuffle, name),
    again: (game, shuffle) => rematch(game, shuffle, name),
    active: () => true,
    turn: game => (game.phase === 'play' ? game.turn : null),
    opening: () => false,
    rest: game => RESTS[game.phase],
    proceed: game => proceed(game, name),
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

export const SCOPA = rulesOf('scopa');
export const ASSO = rulesOf('asso-piglia-tutto');
export const SCOPONE = rulesOf('scopone-scientifico');
export const CIRULLA = rulesOf('cirulla');
export const QUINDICI = rulesOf('scopa-a-15');
