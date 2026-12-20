import { isJoker } from './cards.ts';
import { extendMeld, makeMeld, swapJoker } from './combine.ts';
import { present, refuse } from './errors.ts';
import { keepOne, remove } from './hand.ts';
import { type Meld, meldPoints } from './meld.ts';
import type { Game, Player } from './state.ts';
import { playing } from './turns.ts';

export const OPENING = 40;

export function meld(game: Game, seat: number, groups: readonly (readonly number[])[]): void {
  const player = playing(game, seat);
  remove(player, groups.flat());
  const melds = groups.map(group => present(makeMeld(group), 'questa combinazione non è valida'));
  if (!player.opened) {
    const points = melds.reduce((total, laid) => total + meldPoints(laid), 0);
    refuse(points < OPENING, `per aprire servono ${String(OPENING)} punti, ne hai ${String(points)}`);
    player.opened = true;
    game.openedNow = true;
  }
  keepOne(player);
  game.melds.push(...melds);
}

function target(game: Game, player: Player, index: number): Meld {
  refuse(!player.opened, 'prima devi aprire');
  refuse(game.openedNow, 'puoi toccare le combinazioni in tavola dal prossimo turno');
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
