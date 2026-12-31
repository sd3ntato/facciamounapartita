import { entry } from '../game/errors.ts';
import type { Foresight } from '../game/foresight.ts';
import { single } from '../game/pairing.ts';
import { playable, pointsIn } from './cards.ts';
import { heaviest } from './decide.ts';
import { GIVEN, type Give, type Play } from './moves.ts';
import { ledIn } from './play.ts';
import type { Game } from './state.ts';

const WEIGHED = 5;

function gifts(hand: readonly number[]): Give[] {
  const heavy = heaviest(hand).slice(0, WEIGHED);
  return heavy.flatMap((one, first) => heavy.slice(first + 1).flatMap((two, second) => heavy.slice(first + second + 2).map((three): Give => ({ type: 'give', cards: [one, two, three].slice(0, GIVEN) }))));
}

export const SIGHT: Foresight<Game, Play> = {
  worlds: 8,
  rounds: 13,
  bond: single,
  copy: game => ({ ...game, players: game.players.map(player => ({ ...player, hand: [...player.hand], won: [...player.won] })), stock: [], trick: [...game.trick] }),
  known: ({ players, phase, turn, step }) => (phase === 'give' || step === 0 ? [] : entry(players, (turn + step) % players.length, 'player').received),
  options: ({ players, phase, trick }, seat) => {
    const { hand } = entry(players, seat, 'player');
    return phase === 'give' ? gifts(hand) : playable(hand, ledIn(trick)).map(card => ({ type: 'throw', card }));
  },
  gained: ({ players, outcome }, seat) => (outcome === null ? -pointsIn(entry(players, seat, 'player').won) : -entry(outcome.points, seat, 'points')),
};
