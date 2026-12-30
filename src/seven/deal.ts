import { CHIPS } from '../game/betting.ts';
import { dealtOnce, nextDealer } from '../game/common.ts';
import { entry } from '../game/errors.ts';
import { DECK } from '../game/neapolitan.ts';
import { type Shuffle, shuffledAs } from '../game/random.ts';
import { DOUBLE, HAND } from './stakes.ts';
import type { Game, Player } from './state.ts';

export function seatsAfter({ dealer, players }: { readonly dealer: number; readonly players: readonly unknown[] }): number[] {
  return players.slice(1).map((_, step) => (dealer + step + 1) % players.length);
}

export function takeCard(game: Game, player: Player): void {
  if (game.stock.length === 0) {
    game.stock = shuffledAs(game.gone, `${game.seed} ${String(game.deal)}`);
    game.gone = [];
  }
  player.hand.push(...game.stock.splice(-1));
}

function solvent(players: readonly Pick<Player, 'chips'>[], wanted: number): number {
  const betting = players.filter(({ chips }) => chips > 0).length - 1;
  const bank = players.map((_, step) => (wanted + step) % players.length).find(seat => entry(players, seat, 'player').chips >= Math.max(1, DOUBLE * betting));
  if (bank === undefined) throw new Error('nobody can keep the bank');
  return bank;
}

export function dealHand(game: Game, wanted: number): Game {
  game.dealer = solvent(game.players, wanted);
  for (const player of game.players) Object.assign(player, { hand: [], stake: 0, standing: player.chips > 0 ? 'waiting' : 'absent' });
  const playing = [...seatsAfter(game), game.dealer].filter(seat => entry(game.players, seat, 'player').standing === 'waiting');
  for (const seat of playing) takeCard(game, entry(game.players, seat, 'player'));
  return Object.assign(game, { turn: entry(playing, 0, 'seat'), phase: 'stake', result: null });
}

function begun(chips: readonly number[], quick: boolean, round: number, dealer: number, shuffle: Shuffle): Game {
  const players = chips.map((before): Player => ({ hand: [], chips: before, stake: 0, standing: 'waiting', royals: 0, before }));
  const stock = shuffle(DECK.map(({ id }) => id));
  return dealHand({ players, quick, round, seed: stock.join(), last: false, deal: 1, dealer, turn: dealer, phase: 'stake', stock, gone: [], result: null, outcome: null, ready: [] }, dealer);
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  const bank = entry(shuffle(Array.from({ length: seats }, (_, seat) => seat)), 0, 'seat');
  return begun(Array.from({ length: seats }, () => CHIPS), quick, 1, bank, shuffle);
}

export function heirOf(game: Game): number {
  return game.result?.heir ?? nextDealer(game);
}

export function untouched({ deal, phase, players }: { readonly deal: number; readonly phase: string; readonly players: readonly Pick<Player, 'stake'>[] }): boolean {
  return deal === 1 && phase === 'stake' && players.every(({ stake }) => stake === 0);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => begun(game.players.map(({ chips }) => chips), game.quick, game.round + 1, heirOf(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return begun(game.players.map(() => CHIPS), game.quick, 1, nextDealer(game), shuffle);
}

export function isDeckSpent(stock: number, players: readonly unknown[]): boolean {
  return stock < HAND * players.length;
}

export function isBroke(players: readonly Pick<Player, 'chips'>[]): boolean {
  return players.filter(({ chips }) => chips > 0).length < 2;
}

export function isLast({ quick, last, round, players }: Pick<Game, 'quick' | 'last' | 'round'> & { readonly players: readonly Pick<Player, 'chips'>[] }): boolean {
  return quick || last || round === players.length || isBroke(players);
}
