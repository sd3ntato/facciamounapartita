import { COMMON, same } from '../game/common.ts';
import { lowestWins } from '../game/kin.ts';
import type { Rules } from '../game/rules.ts';
import { seatsOf } from '../game/seating.ts';
import { tallyOver, winnersOf } from '../game/tally.ts';
import type { AsinoName } from './cards.ts';
import { newGame, nextHand, rematch } from './deal.ts';
import { decide } from './decide.ts';
import type { Play } from './moves.ts';
import { perform, proceed } from './play.ts';
import type { Game, Phase } from './state.ts';
import { type TableView, tableView } from './table.ts';

const RESTS: Readonly<Partial<Record<Phase, number>>> = { pairing: 3800, shown: 1900 };

function rulesOf(name: AsinoName): Rules<Game, Play, TableView> {
  return {
    ...COMMON,
    begin: (seats, quick, shuffle) => newGame(name, seats, quick, shuffle),
    play: perform,
    next: nextHand,
    again: rematch,
    active: ({ phase, players }, seat) => phase === 'over' || players[seat]?.hand.length !== 0,
    turn: ({ phase, turn }) => (phase === 'play' ? turn : null),
    opening: () => false,
    rest: ({ phase }) => RESTS[phase] ?? null,
    proceed,
    relinquish: same,
    decide,
    ponder: null,
    table: tableView,
    scores: ({ players, outcome }) => players.map((_, seat) => Number(outcome?.loser === seat)),
    fewest: lowestWins(name),
    seats: seatsOf(name),
    winners: winnersOf,
    tally: tallyOver<Game>(winnersOf),
  };
}

export const ASINO = rulesOf('asino');
export const UOMO_NERO = rulesOf('uomo-nero');
