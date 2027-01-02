import { entry } from '../game/errors.ts';
import { FOOL } from '../tarocchino/cards.ts';
import { paying, sideOf } from '../tarocchino/score.ts';
import { victors } from '../terziglio/score.ts';
import { ROUNDS } from './deal.ts';
import type { Contract } from './moves.ts';
import type { Best, Game } from './state.ts';

const LEAST = 5;
const POSTA = 10;
const STAKES: Readonly<Record<Contract, number>> = { asking: 1, unaided: 2 };
const ALONE = 0;
const TOGETHER = 1;

export function posteIn(points: number): number {
  return Math.max(0, Math.floor((points - LEAST) / POSTA));
}

export function callerIn({ best }: Pick<Game, 'best'>): Best {
  if (best === null) throw new Error('nobody plays alone');
  return best;
}

export function pilesOf(game: Pick<Game, 'players' | 'stock' | 'best' | 'catcher'>, last: number): readonly number[][] {
  const { players, stock, catcher } = game;
  const { seat: alone, contract } = callerIn(game);
  const yielded = contract === 'asking' ? entry(players, alone, 'player').tricks === 0 : last !== alone;
  const keeper = yielded ? TOGETHER : ALONE;
  const won = [players.filter((_, seat) => seat === alone), players.filter((_, seat) => seat !== alone)];
  const piles = won.map((side, index) => [...side.flatMap(player => player.won), ...index === keeper ? stock : []]);
  const owing = won.findIndex(side => side.some(player => player.won.includes(FOOL)));
  return catcher === null || owing === (catcher === alone ? ALONE : TOGETHER) ? piles : paying(piles, owing);
}

export function settle(game: Game, last: number): void {
  const { players, quick, round } = game;
  const { seat: alone, contract } = callerIn(game);
  const piles = pilesOf(game, last);
  const [own, other] = [ALONE, TOGETHER].map(index => {
    const among = players.filter((_, seat) => (seat === alone) === (index === ALONE));
    return sideOf(entry(piles, index, 'pile'), (last === alone) === (index === ALONE), among);
  });
  if (own === undefined || other === undefined) throw new Error('a side is missing');
  const poste = posteIn(Math.max(own.gain, other.gain)) * STAKES[contract] * Math.sign(own.gain - other.gain);
  const changes = players.map((_, seat) => (seat === alone ? poste * (players.length - 1) : -poste));
  players.forEach((player, seat) => { player.score += entry(changes, seat, 'change'); });
  const over = quick || round === ROUNDS;
  game.outcome = { sides: players.map((_, seat) => (seat === alone ? own : other)), poste: Math.abs(poste), changes, winners: over ? victors(players.map(({ score }) => score), changes, quick) : [] };
  game.phase = over ? 'over' : 'scored';
}
