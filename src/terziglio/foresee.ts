import { entry } from '../game/errors.ts';
import type { Foresight } from '../game/foresight.ts';
import { single } from '../game/pairing.ts';
import { playable, thirdsIn } from '../tressette/cards.ts';
import { ledIn } from '../tressette/play.ts';
import { BURIED, contractsOver } from './calling.ts';
import { askable, lightest } from './decide.ts';
import type { Play } from './moves.ts';
import type { Game } from './state.ts';

const WEIGHED = 7;
const MAKING = 30;

export function swapped(light: readonly number[], count: number): number[][] {
  const first = light.slice(0, count);
  return [first, ...first.flatMap(kept => light.slice(count).map(id => [...first.filter(other => other !== kept), id]))];
}

function options({ players, phase, best, trick, asked }: Game, seat: number): Play[] {
  const { hand } = entry(players, seat, 'player');
  switch (phase) {
    case 'call': return [{ type: 'pass' }, ...contractsOver(best).map(contract => ({ type: 'bid' as const, contract }))];
    case 'ask': return askable(hand).map(card => ({ type: 'ask', card }));
    case 'repay': return hand.filter(card => card !== asked?.card).map(card => ({ type: 'repay', card }));
    case 'bury': return swapped(lightest(hand).slice(0, WEIGHED), BURIED).map(cards => ({ type: 'bury', cards }));
    default: return playable(hand, ledIn(trick)).map(card => ({ type: 'throw', card }));
  }
}

export const SIGHT: Foresight<Game, Play> = {
  worlds: 8,
  rounds: 12,
  bond: single,
  copy: game => ({ ...game, players: game.players.map(player => ({ ...player, hand: [...player.hand], won: [...player.won] })), stock: [...game.stock], trick: [...game.trick] }),
  known: ({ best, stock, asked, phase }, seat) => (phase === 'play' && best?.seat === seat ? stock : asked === null || asked.holder === null || best?.seat === seat ? [] : [asked.card]),
  options,
  gained: ({ players, best, outcome }, seat) => {
    if (best === null) return 0;
    const side = players.reduce((sum, { won }, other) => sum + (other === best.seat ? 1 : -1) * thirdsIn(won), 0) + (outcome === null ? 0 : outcome.made ? MAKING : -MAKING);
    return seat === best.seat ? 2 * side : -side;
  },
};
