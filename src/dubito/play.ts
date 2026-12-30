import { entry, present, refuse } from '../game/errors.ts';
import { rankAfter, rankOf } from './cards.ts';
import { MOST, type Play } from './moves.ts';
import type { Claim, Game } from './state.ts';

function honest({ cards, rank }: Claim): boolean {
  return cards.every(id => rankOf(id) === rank);
}

function show(game: Game, claim: Claim, seat: number | null): void {
  game.doubt = { seat, honest: honest(claim) };
  game.phase = 'shown';
}

function lay(game: Game, seat: number, cards: readonly number[]): void {
  const player = entry(game.players, seat, 'player');
  refuse(cards.length === 0 || cards.length > MOST, `si calano da 1 a ${String(MOST)} carte`);
  refuse(new Set(cards).size !== cards.length || cards.some(id => !player.hand.includes(id)), 'non hai queste carte');
  const claim = { seat, rank: game.rank, cards };
  if (game.claim !== null) game.pile.push(...game.claim.cards);
  player.hand = player.hand.filter(id => !cards.includes(id));
  game.claim = claim;
  game.rank = rankAfter(game.rank);
  game.turn = (seat + 1) % game.players.length;
  if (player.hand.length === 0) show(game, claim, null);
}

export function perform(game: Game, seat: number, play: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(game.phase !== 'play', 'le carte sono scoperte');
  if (play.type === 'claim') {
    refuse(game.turn !== seat, 'non è il tuo turno');
    lay(game, seat, play.cards);
    return game;
  }
  const claim = present(game.claim?.seat === seat ? null : game.claim, 'non c’è niente da dubitare');
  refuse(claim.rank !== play.rank, 'troppo tardi: hanno già calato altre carte');
  show(game, claim, seat);
  return game;
}

export function loserOf({ claim, doubt }: Pick<Game, 'doubt'> & { readonly claim: Pick<Claim, 'seat'> | null }): number | null {
  if (claim === null || doubt === null) return null;
  return doubt.honest ? doubt.seat : claim.seat;
}

export function proceed(game: Game): Game {
  const { claim } = game;
  if (game.phase !== 'shown' || claim === null) throw new Error('nothing is resting on this table');
  const loser = loserOf(game);
  if (loser === null) {
    game.outcome = { winners: [claim.seat] };
    game.phase = 'over';
    return game;
  }
  entry(game.players, loser, 'player').hand.push(...game.pile, ...claim.cards);
  return Object.assign(game, { pile: [], claim: null, doubt: null, phase: 'play' });
}
