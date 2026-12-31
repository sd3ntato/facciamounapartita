import { entry } from '../game/errors.ts';
import { allied, leadersOf } from '../game/pairing.ts';
import { card, FOOL, pointsIn, TRUMP } from './cards.ts';
import { meldsIn } from './melds.ts';
import type { Game, Side } from './state.ts';

export const TARGET = 800;
export const LAST = 6;

const SPARE = 6;

function worthless(id: number): boolean {
  const { suit, rank, points } = card(id);
  return points === 1 && (suit === TRUMP ? rank > 2 : rank >= SPARE);
}

function spare(pile: readonly number[]): number | null {
  const cards = pile.filter(worthless).sort((one, other) => Number(card(one).suit === TRUMP) - Number(card(other).suit === TRUMP) || card(one).rank - card(other).rank);
  return cards[0] ?? null;
}

export function pilesOf({ players, stock, dealer }: Pick<Game, 'players' | 'stock' | 'dealer'>): readonly number[][] {
  const pile = (side: number): number[] => players.flatMap(({ won }, seat) => (seat % 2 === side ? won : []));
  const tricks = players.reduce((total, player, seat) => total + (allied(seat, dealer, players.length) ? player.tricks : 0), 0);
  const keeper = (dealer + (tricks === 0 ? 1 : 0)) % 2;
  const piles = [0, 1].map(side => [...pile(side), ...side === keeper ? stock : []]);
  const owing = piles.find(own => own.length % 2 === 1 && own.includes(FOOL));
  if (owing === undefined) return piles;
  const leaving = spare(owing) ?? FOOL;
  return piles.map(own => (own === owing ? own.filter(id => id !== leaving) : [...own, leaving]));
}

export function settle(game: Game, last: number): void {
  const { players, quick } = game;
  const piles = pilesOf(game);
  const sides = players.map((_, seat): Side => {
    const pile = entry(piles, seat % 2, 'pile');
    const [cards, melds, final] = [pointsIn(pile), meldsIn(pile), allied(seat, last, players.length) ? LAST : 0];
    const declared = players.reduce((total, player, other) => total + (allied(seat, other, players.length) ? player.declared?.points ?? 0 : 0), 0);
    return { cards, last: final, melds, declared, gain: cards + final + melds.points + declared };
  });
  players.forEach((player, seat) => { player.score += entry(sides, seat, 'side').gain; });
  const scores = players.map(({ score }) => score);
  const winners = quick || Math.max(...scores) >= TARGET ? leadersOf(scores, allied) : [];
  game.outcome = { sides, winners };
  game.phase = quick || winners.length > 0 ? 'over' : 'scored';
}
