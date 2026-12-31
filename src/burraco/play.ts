import { entry, GameError, present, refuse } from '../game/errors.ts';
import { isWild } from '../game/french.ts';
import { remove } from '../game/hand.ts';
import { type Draft, lifted, place, stage, UNFIT } from '../game/laid.ts';
import type { Meld } from '../game/meld.ts';
import { homeOf, meldsOf } from '../game/sides.ts';
import { acting } from '../game/turns.ts';
import { burracoOf, extendMeld, makeMeld } from './meld.ts';
import type { Play } from './moves.ts';
import { settle } from './score.ts';
import { type Game, type Player, playerAt, sideAt, teamOf, THREE } from './state.ts';

export const LEFT_IN_STOCK = 2;
export const IDLE_TURNS = 20;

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

interface Standing {
  readonly pot: boolean;
  readonly melds: readonly Meld[];
}

export function closable(melds: readonly Meld[]): boolean {
  return melds.some(meld => burracoOf(meld) !== null);
}

export function stuck(hand: readonly number[], { pot, melds }: Standing, barred: number | null): string | null {
  const [last, ...others] = hand;
  if (last === undefined) return pot ? 'per chiudere devi tenere una carta da scartare' : null;
  if (others.length > 0) return null;
  if (last === barred) return 'ti resterebbe solo la carta appena presa, che non puoi scartare';
  if (!pot) return null;
  if (!closable(melds)) return 'senza un burraco non puoi chiudere: tieni almeno due carte';
  return isWild(last) ? 'non puoi chiudere scartando un jolly o una pinella' : null;
}

function part(game: Game, seat: number): void {
  if (game.players.length !== THREE || game.alone !== null) return;
  game.alone = seat;
  game.owners = game.owners.map(owner => teamOf(game, owner));
}

function reach(game: Game, seat: number, player: Player): void {
  if (player.hand.length > 0 || sideAt(game, seat).pot) return;
  player.hand = present(game.pots.pop(), 'i pozzetti sono finiti');
  part(game, seat);
  const team = teamOf(game, seat);
  for (const other of game.players.keys()) if (teamOf(game, other) === team) entry(game.sides, homeOf(other, game.sides), 'side').pot = true;
}

function settled(game: Game, seat: number): void {
  const player = playerAt(game, seat);
  const reason = stuck(player.hand, { pot: sideAt(game, seat).pot, melds: meldsOf(game, teamOf(game, seat)) }, game.barred);
  if (reason !== null) throw new GameError(reason);
  game.idle = 0;
  reach(game, seat, player);
}

function doubled(game: Game, side: number, groups: readonly Meld[]): boolean {
  const ranksIn = (melds: readonly Meld[]): number[] => melds.filter(meld => meld.kind === 'set').map(({ rank }) => rank);
  const [laid, added] = [ranksIn(meldsOf(game, side)), ranksIn(groups)];
  return new Set(added).size !== added.length || added.some(rank => laid.includes(rank));
}

function commit(game: Game, seat: number, groups: readonly Pick<Draft, 'cards' | 'at'>[]): void {
  if (groups.length === 0) return;
  const own = teamOf(game, seat);
  remove(playerAt(game, seat), groups.flatMap(({ cards }) => cards));
  const melds = groups.map(({ cards }) => present(makeMeld(cards), UNFIT));
  refuse(doubled(game, own, melds), 'una combinazione di quel valore c’è già: attacca lì le carte');
  game.melds.push(...melds);
  game.places.push(...groups.map(({ at }) => at));
  game.owners.push(...melds.map(() => own));
  game.draft = [];
  settled(game, seat);
}

function fly(game: Game, seat: number): void {
  const { hand } = playerAt(game, seat);
  const made = game.draft.map(({ cards }) => makeMeld(cards)).filter(meld => meld !== null);
  const all = game.draft.reduce((sum, { cards }) => sum + cards.length, 0) === hand.length;
  if (all && made.length === game.draft.length && !sideAt(game, seat).pot && !doubled(game, teamOf(game, seat), made)) commit(game, seat, game.draft);
}

function attach(game: Game, seat: number, index: number, ids: readonly number[]): void {
  const player = acting(game, seat, 'play');
  const meld = present(game.melds[index], 'quella combinazione non esiste');
  refuse(game.owners[index] !== teamOf(game, seat), 'quella combinazione è degli avversari');
  remove(player, ids);
  game.melds[index] = present(extendMeld(meld, ids), 'quelle carte non si attaccano lì');
  game.draft = lifted(game.draft, ids);
  settled(game, seat);
  fly(game, seat);
}

function discard(game: Game, seat: number, id: number): void {
  const player = acting(game, seat, 'play');
  refuse(!player.hand.includes(id), 'quella carta non è nella tua mano');
  refuse(id === game.barred, 'non puoi scartare la carta appena presa');
  game.draft = lifted(game.draft, [id]);
  commit(game, seat, game.draft);
  const closing = sideAt(game, seat).pot && player.hand.length === 1;
  refuse(closing && !closable(meldsOf(game, teamOf(game, seat))), 'per chiudere serve un burraco');
  refuse(closing && isWild(id), 'non puoi chiudere scartando un jolly o una pinella');
  remove(player, [id]);
  game.pile.push(id);
  game.barred = null;
  if (closing) {
    settle(game, seat);
    return;
  }
  reach(game, seat, player);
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
    case 'lay': acting(game, seat, 'play'); commit(game, seat, [move]); return game;
    case 'stage': stage(game, acting(game, seat, 'play'), move.groups); if (!move.live) fly(game, seat); return game;
    case 'place': place(game, move.meld, move.at); return game;
    case 'attach': attach(game, seat, move.meld, move.cards); return game;
    case 'discard': discard(game, seat, move.card); return game;
  }
}
