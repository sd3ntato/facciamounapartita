import { entry, refuse } from '../game/errors.ts';
import { card, cardAt, type Suit, suitName } from '../game/neapolitan.ts';
import { allied, leadersOf } from '../game/pairing.ts';
import { takerOf, type Thrown } from '../game/trick.ts';
import { beats, playable } from '../tressette/cards.ts';
import { firstTrick } from '../tressette/deal.ts';
import { ledIn, mustFollow } from '../tressette/play.ts';
import { gained } from '../tressette/score.ts';
import type { Play, Word } from './moves.ts';
import type { Game } from './state.ts';

export const TARGET = 41;
export const CRICCA = 3;
const HONOURS = [1, 2, 3] as const;

export function tops(challenger: number, held: number, trump: Suit): boolean {
  if (card(challenger).suit === card(held).suit) return beats(challenger, held);
  return card(challenger).suit === trump;
}

export function holderIn(trick: readonly Thrown[], trump: Suit | null): Thrown | null {
  return trump === null ? null : takerOf(trick, (challenger, held) => tops(challenger, held, trump));
}

export function hasCricca(hand: readonly number[], trump: Suit): boolean {
  return HONOURS.every(rank => hand.includes(cardAt(rank, trump)));
}

export function wrongWord(hand: readonly number[], id: number, word: Word): string | null {
  const { suit } = card(id);
  const others = hand.some(other => other !== id && card(other).suit === suit);
  if (word === 'volo' && others) return `hai altre carte di ${suitName(suit)}: non puoi dire volo`;
  if (word === 'striscio' && !others) return `non hai altre carte di ${suitName(suit)}: non puoi dire striscio`;
  return null;
}

function declare(game: Game, seat: number, trump: Suit): void {
  if (!hasCricca(entry(game.players, seat, 'player').hand, trump)) return;
  game.cricca = seat;
  game.players.forEach((player, other) => {
    if (!allied(seat, other, game.players.length)) return;
    player.called += CRICCA;
    player.score += CRICCA;
  });
}

function speak(game: Game, seat: number, id: number, word: Word): void {
  refuse(game.trick.length > 0, 'parla solo chi apre la presa');
  const wrong = wrongWord(entry(game.players, seat, 'player').hand, id, word);
  if (wrong !== null) refuse(true, wrong);
  game.word = word;
  if (word === 'busso') game.asked = { seat, suit: card(id).suit };
}

function lay(game: Game, seat: number, id: number, word: Word | null): void {
  const player = entry(game.players, seat, 'player');
  if (game.trump === null) throw new Error('nobody has named the trumps');
  refuse(!player.hand.includes(id), 'quella carta non è nella tua mano');
  const rule = mustFollow(player.hand, game.trick);
  if (rule !== null) refuse(!playable(player.hand, ledIn(game.trick)).includes(id), rule);
  if (word !== null) speak(game, seat, id, word);
  if (firstTrick(game)) declare(game, seat, game.trump);
  player.hand = player.hand.filter(other => other !== id);
  game.trick.push({ seat, card: id });
  if (game.trick.length === game.players.length) game.phase = 'taken';
  else game.turn = (seat + 1) % game.players.length;
}

export function perform(game: Game, seat: number, move: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse((game.phase !== 'name' && game.phase !== 'play') || game.turn !== seat, 'non è il tuo turno');
  refuse(game.phase === 'name' && move.type !== 'name', 'prima si sceglie la briscola');
  switch (move.type) {
    case 'name':
      refuse(game.phase !== 'name', 'la briscola è già scelta');
      game.trump = move.suit;
      game.phase = 'play';
      break;
    case 'throw': lay(game, seat, move.card, null); break;
    case 'lead': lay(game, seat, move.card, move.word);
  }
  return game;
}

function settle(game: Game, last: number): void {
  const counts = gained(game.players, last);
  game.players.forEach((player, seat) => { player.score += entry(counts, seat, 'count').points - player.called; });
  const scores = game.players.map(({ score }) => score);
  const winners = game.quick || Math.max(...scores) >= TARGET ? leadersOf(scores, allied) : [];
  game.outcome = { counts, winners };
  game.phase = game.quick || winners.length > 0 ? 'over' : 'scored';
}

export function collect(game: Game): Game {
  const taker = holderIn(game.trick, game.trump);
  if (game.phase !== 'taken' || taker === null) throw new Error('there is no trick to collect');
  entry(game.players, taker.seat, 'player').won.push(...game.trick.map(({ card: id }) => id));
  game.trick = [];
  game.word = null;
  game.cricca = null;
  game.turn = taker.seat;
  game.phase = 'play';
  if (game.players.every(({ hand }) => hand.length === 0)) settle(game, taker.seat);
  return game;
}
