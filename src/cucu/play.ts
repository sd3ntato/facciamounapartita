import { entry, refuse } from '../game/errors.ts';
import { card } from '../game/neapolitan.ts';
import { leadersOf, single } from '../game/pairing.ts';
import { dealAgain, isCucu, nextAlive, takeCard } from './deal.ts';
import type { Play } from './moves.ts';
import type { Game } from './state.ts';

function heldBy({ players }: Game, seat: number): number {
  const held = entry(players, seat, 'player').card;
  if (held === null) throw new Error('a player without lives has no card');
  return held;
}

function aliveIn({ players }: Game): number[] {
  return players.flatMap(({ lives }, seat) => (lives > 0 ? [seat] : []));
}

function show(game: Game): void {
  const alive = aliveIn(game);
  const rankOf = (seat: number): number => card(heldBy(game, seat)).rank;
  const least = Math.min(...alive.map(rankOf));
  const lowest = alive.filter(seat => rankOf(seat) === least);
  const counts = alive.some(seat => !lowest.includes(seat) || entry(game.players, seat, 'player').lives > 1);
  if (counts) for (const seat of lowest) entry(game.players, seat, 'player').lives -= 1;
  game.result = { lowest, counts };
  game.phase = 'shown';
}

function exchange(game: Game, seat: number): void {
  const player = entry(game.players, seat, 'player');
  if (seat === game.dealer) {
    player.said = 'draws';
    player.card = takeCard(game);
    return;
  }
  const other = entry(game.players, nextAlive(game, seat), 'player');
  const wanted = heldBy(game, nextAlive(game, seat));
  if (isCucu(wanted)) {
    player.said = 'keeps';
    other.said = 'cucu';
    return;
  }
  player.said = 'swaps';
  other.card = heldBy(game, seat);
  other.taken = wanted;
  player.card = wanted;
}

function pass(game: Game, seat: number): void {
  if (seat === game.dealer) {
    show(game);
    return;
  }
  const next = nextAlive(game, seat);
  if (entry(game.players, next, 'player').said === 'cucu') pass(game, next);
  else game.turn = next;
}

export function perform(game: Game, seat: number, { type }: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(game.phase !== 'play' || game.turn !== seat, 'non è il tuo turno');
  if (type === 'trade') exchange(game, seat);
  else entry(game.players, seat, 'player').said = 'keeps';
  pass(game, seat);
  return game;
}

export function proceed(game: Game): Game {
  if (game.phase !== 'shown') throw new Error('nothing is resting on this table');
  const alive = aliveIn(game);
  if (alive.length > 1 && !game.last) return dealAgain(game);
  game.outcome = { winners: leadersOf(game.players.map(({ lives }) => lives), single) };
  game.phase = 'over';
  return game;
}
