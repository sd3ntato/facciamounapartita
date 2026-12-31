import { entry, present, refuse } from '../game/errors.ts';
import { shuffledAs } from '../game/random.ts';
import { type AsinoName, rankOf } from './cards.ts';
import type { Play } from './moves.ts';
import type { Game } from './state.ts';

export function pairsIn(name: AsinoName, hand: readonly number[]): number[][] {
  const waiting = new Map<number, number>();
  const pairs: number[][] = [];
  for (const id of hand) {
    const rank = rankOf(name, id);
    const mate = waiting.get(rank);
    if (mate === undefined) waiting.set(rank, id);
    else {
      waiting.delete(rank);
      pairs.push([mate, id]);
    }
  }
  return pairs;
}

export function besideOf(sizes: readonly number[], seat: number, way: 1 | -1): number {
  const step = sizes.findIndex((_, index) => entry(sizes, (seat + way * (index + 1) + sizes.length * 2) % sizes.length, 'size') > 0);
  if (step < 0) throw new Error('nobody holds any card');
  return (seat + way * (step + 1) + sizes.length * 2) % sizes.length;
}

function sizesOf({ players }: Game): number[] {
  return players.map(({ hand }) => hand.length);
}

function passed(game: Game, seat: number): Game {
  const holders = game.players.flatMap(({ hand }, index) => (hand.length > 0 ? [index] : []));
  const [loser] = holders;
  if (loser !== undefined && holders.length === 1) return Object.assign(game, { phase: 'over', outcome: { loser, winners: game.players.flatMap((_, index) => (index === loser ? [] : [index])) } });
  return Object.assign(game, { phase: 'play', turn: besideOf(sizesOf(game), seat, 1) });
}

function pulled(game: Game, seat: number, at: number): Game {
  const from = besideOf(sizesOf(game), seat, -1);
  const source = entry(game.players, from, 'player');
  const player = entry(game.players, seat, 'player');
  const card = present(source.hand[at], 'quella carta non c’è più');
  source.hand = source.hand.filter(id => id !== card);
  const mate = player.hand.find(id => rankOf(game.name, id) === rankOf(game.name, card));
  game.pulls += 1;
  game.nudged = null;
  game.pull = { seat, from, at, pair: mate === undefined ? null : [mate, card] };
  if (mate === undefined) {
    player.hand = shuffledAs([...player.hand, card], `${player.hand.join(' ')} ${String(game.pulls)}`);
    return passed(game, seat);
  }
  player.hand = player.hand.filter(id => id !== mate);
  game.phase = 'shown';
  return game;
}

export function perform(game: Game, seat: number, play: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(game.phase !== 'play', 'aspetta un momento');
  if (play.type === 'pull') {
    refuse(game.turn !== seat, 'non è il tuo turno');
    return pulled(game, seat, play.at);
  }
  refuse(besideOf(sizesOf(game), game.turn, -1) !== seat, 'nessuno sta pescando da te');
  const { hand } = entry(game.players, seat, 'player');
  const at = hand.indexOf(play.card);
  refuse(at < 0, 'non hai quella carta');
  game.nudged = game.nudged === at ? null : at;
  return game;
}

export function proceed(game: Game): Game {
  if (game.phase === 'shown') {
    const { seat, pair } = present(game.pull, 'nothing has been pulled');
    game.pile.push(...present(pair, 'no pair is resting on this table'));
    return passed(game, seat);
  }
  if (game.phase !== 'pairing') throw new Error('nothing is resting on this table');
  for (const player of game.players) {
    const gone = pairsIn(game.name, player.hand).flat();
    player.hand = player.hand.filter(id => !gone.includes(id));
    game.pile.push(...gone);
  }
  const sizes = sizesOf(game);
  const start = sizes.map((_, step) => (game.dealer + 1 + step) % sizes.length).find(seat => entry(sizes, seat, 'size') === Math.max(...sizes));
  return passed(game, present(start, 'nobody holds any card'));
}
