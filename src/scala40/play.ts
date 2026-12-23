import { isJoker } from '../game/french.ts';
import { extendMeld, makeMeld, swapJoker } from './combine.ts';
import { present, refuse } from '../game/errors.ts';
import { keepOne, remove } from '../game/hand.ts';
import type { Meld } from '../game/meld.ts';
import { meldPoints } from './meld.ts';
import type { Game, Player } from './state.ts';
import { playing } from './turns.ts';

export const OPENING = 40;

export function meld(game: Game, seat: number, groups: readonly (readonly number[])[]): void {
  const player = playing(game, seat);
  remove(player, groups.flat());
  const melds = groups.map(group => present(makeMeld(group), 'questa combinazione non è valida: tocca le carte per riprenderle'));
  if (!player.opened) {
    const points = melds.reduce((total, laid) => total + meldPoints(laid), 0);
    refuse(points < OPENING, `per aprire servono ${String(OPENING)} punti, ne hai ${String(points)}: tocca le carte per riprenderle`);
    player.opened = true;
  }
  keepOne(player);
  game.melds.push(...melds);
}

function target(game: Game, player: Player, index: number): Meld {
  refuse(!player.opened, 'prima devi aprire');
  return present(game.melds[index], 'quella combinazione non esiste');
}

export function attach(game: Game, seat: number, index: number, ids: readonly number[]): void {
  const player = playing(game, seat);
  const laid = target(game, player, index);
  remove(player, ids);
  game.melds[index] = present(extendMeld(laid, ids), 'quelle carte non si attaccano lì');
  keepOne(player);
}

export function swap(game: Game, seat: number, index: number, id: number): void {
  const player = playing(game, seat);
  const laid = target(game, player, index);
  remove(player, [id]);
  game.melds[index] = present(swapJoker(laid, id), 'quella carta non sostituisce il jolly');
  const joker = laid.cards.find(isJoker);
  if (joker === undefined) throw new Error('the swapped meld had no joker');
  player.hand.push(joker);
}
