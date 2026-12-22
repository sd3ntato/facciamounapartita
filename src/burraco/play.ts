import { GameError, present, refuse } from '../game/errors.ts';
import { burracoOf, extendMeld, isWild, makeMeld, type Meld } from './meld.ts';
import type { Play } from './moves.ts';
import { settle } from './score.ts';
import { type Game, type Player, playerAt, type Side, sideAt } from './state.ts';

export const LEFT_IN_STOCK = 2;
export const IDLE_TURNS = 20;

interface Melded {
  readonly melds: readonly Meld[];
}

function acting(game: Game, seat: number, phase: 'draw' | 'play'): Player {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(game.phase === 'scored', 'la mano è finita');
  refuse(game.turn !== seat, 'non è il tuo turno');
  refuse(game.phase !== phase, phase === 'draw' ? 'hai già pescato' : 'prima devi pescare');
  return playerAt(game, seat);
}

function draw(game: Game, seat: number): void {
  const player = acting(game, seat, 'draw');
  const id = game.stock.pop();
  if (id === undefined) throw new Error('the stock ran out during a hand');
  player.hand.push(id);
  game.idle = 0;
  game.phase = 'play';
}

function take(game: Game, seat: number): void {
  const player = acting(game, seat, 'draw');
  const [only, ...others] = game.pile;
  if (only === undefined) throw new Error('the pile is empty');
  game.barred = others.length === 0 ? only : null;
  game.idle = others.length === 0 ? game.idle + 1 : 0;
  player.hand.push(...game.pile);
  game.pile = [];
  game.phase = 'play';
}

function remove(player: Player, ids: readonly number[]): void {
  refuse(ids.length === 0, 'scegli almeno una carta');
  refuse(new Set(ids).size !== ids.length, 'hai scelto la stessa carta due volte');
  refuse(ids.some(id => !player.hand.includes(id)), 'quella carta non è nella tua mano');
  player.hand = player.hand.filter(id => !ids.includes(id));
}

export function closable({ melds }: Melded): boolean {
  return melds.some(meld => burracoOf(meld) !== null);
}

export function stuck(hand: readonly number[], side: Pick<Side, 'pot'> & Melded, barred: number | null): string | null {
  const [last, ...others] = hand;
  if (last === undefined) return side.pot ? 'per chiudere devi tenere una carta da scartare' : null;
  if (others.length > 0) return null;
  if (last === barred) return 'ti resterebbe solo la carta appena presa, che non puoi scartare';
  if (!side.pot) return null;
  if (!closable(side)) return 'senza un burraco non puoi chiudere: tieni almeno due carte';
  return isWild(last) ? 'non puoi chiudere scartando un jolly o una pinella' : null;
}

function reach(game: Game, player: Player, side: Side): void {
  if (player.hand.length > 0 || side.pot) return;
  player.hand = present(game.pots.pop(), 'i pozzetti sono finiti');
  side.pot = true;
}

function settled(game: Game, seat: number): void {
  const player = playerAt(game, seat);
  const side = sideAt(game, seat);
  const reason = stuck(player.hand, side, game.barred);
  if (reason !== null) throw new GameError(reason);
  game.idle = 0;
  reach(game, player, side);
}

function lay(game: Game, seat: number, ids: readonly number[]): void {
  remove(acting(game, seat, 'play'), ids);
  const side = sideAt(game, seat);
  const meld = present(makeMeld(ids), 'questa combinazione non è valida');
  refuse(meld.kind === 'set' && side.melds.some(other => other.kind === 'set' && other.rank === meld.rank), 'una combinazione di quel valore c’è già: attacca lì le carte');
  side.melds.push(meld);
  settled(game, seat);
}

function attach(game: Game, seat: number, index: number, ids: readonly number[]): void {
  remove(acting(game, seat, 'play'), ids);
  const { melds } = sideAt(game, seat);
  const meld = present(melds[index], 'quella combinazione non esiste');
  melds[index] = present(extendMeld(meld, ids), 'quelle carte non si attaccano lì');
  settled(game, seat);
}

function discard(game: Game, seat: number, id: number): void {
  const player = acting(game, seat, 'play');
  const side = sideAt(game, seat);
  refuse(id === game.barred, 'non puoi scartare la carta appena presa');
  const closing = side.pot && player.hand.length === 1;
  refuse(closing && !closable(side), 'per chiudere serve un burraco');
  refuse(closing && isWild(id), 'non puoi chiudere scartando un jolly o una pinella');
  remove(player, [id]);
  game.pile.push(id);
  game.barred = null;
  if (closing) {
    settle(game, seat);
    return;
  }
  reach(game, player, side);
  if (game.stock.length <= LEFT_IN_STOCK || game.idle >= IDLE_TURNS) {
    settle(game, null);
    return;
  }
  game.turn = (seat + 1) % game.players.length;
  game.phase = 'draw';
}

export function perform(game: Game, seat: number, move: Play): Game {
  switch (move.type) {
    case 'draw': draw(game, seat); return game;
    case 'take': take(game, seat); return game;
    case 'lay': lay(game, seat, move.cards); return game;
    case 'attach': attach(game, seat, move.meld, move.cards); return game;
    case 'discard': discard(game, seat, move.card); return game;
  }
}
