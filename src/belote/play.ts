import { entry, refuse } from '../game/errors.ts';
import { KING, plain, type Suit, suitName, SUITS } from '../game/french.ts';
import { allied } from '../game/pairing.ts';
import type { Thrown } from '../game/trick.ts';
import { bound, holderIn, QUEEN, suitOf } from './cards.ts';
import { dealAgain, HAND } from './deal.ts';
import { meldRank, meldsIn } from './melds.ts';
import type { Play } from './moves.ts';
import { settle } from './score.ts';
import type { Declared, Game } from './state.ts';

const PAIR: readonly number[] = [QUEEN, KING];

export function royal(id: number, trump: Suit): boolean {
  const { rank, suit } = plain(id);
  return suit === trump && PAIR.includes(rank);
}

export function acceptable({ turned, passes }: Pick<Game, 'turned' | 'passes'>, seats: number): readonly Suit[] {
  const own = suitOf(turned);
  return passes < seats ? [own] : SUITS.filter(suit => suit !== own);
}

function pass(game: Game): Game {
  game.passes += 1;
  game.turn = (game.turn + 1) % game.players.length;
  if (game.passes === game.players.length * 2) game.phase = 'passed';
  return game;
}

function accept(game: Game, seat: number, suit: Suit): Game {
  const { players, turned, dealer, stock } = game;
  refuse(!acceptable(game, players.length).includes(suit), `non puoi scegliere ${suitName(suit)}`);
  entry(players, seat, 'player').hand.push(turned);
  for (const player of players) player.hand.push(...stock.splice(-(HAND - player.hand.length)));
  Object.assign(game, { trump: suit, bidder: seat, turn: (dealer + 1) % players.length, phase: 'play' });
  return game;
}

function throwCard(game: Game, seat: number, id: number): Game {
  const { players, trick, trump } = game;
  const player = entry(players, seat, 'player');
  if (trump === null) throw new Error('nobody has accepted the trumps');
  refuse(!player.hand.includes(id), 'quella carta non è nella tua mano');
  const { cards, duty } = bound({ hand: player.hand, trick, trump, seat, seats: players.length });
  if (!cards.includes(id) && duty !== null) refuse(true, `devi ${duty}`);
  if (royal(id, trump) && player.hand.filter(held => royal(held, trump)).length === PAIR.length) game.belote = seat;
  player.hand = player.hand.filter(held => held !== id);
  trick.push({ seat, card: id });
  if (trick.length === players.length) game.phase = 'taken';
  else game.turn = (seat + 1) % players.length;
  return game;
}

export function perform(game: Game, seat: number, move: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse((game.phase !== 'accept' && game.phase !== 'play') || game.turn !== seat, 'non è il tuo turno');
  refuse(game.phase === 'accept' && move.type === 'throw', 'prima si sceglie la briscola');
  refuse(game.phase === 'play' && move.type !== 'throw', 'la briscola è già scelta');
  switch (move.type) {
    case 'pass': return pass(game);
    case 'accept': return accept(game, seat, move.suit);
    case 'throw': return throwCard(game, seat, move.card);
  }
}

function declarations({ players }: Game, trick: readonly Thrown[], trump: Suit): Declared[] {
  const all = trick.flatMap(({ seat, card }) => meldsIn([...entry(players, seat, 'player').hand, card]).map((meld): Declared => ({ ...meld, seat })));
  const top = Math.max(...all.map(meld => meldRank(meld, trump)));
  const best = all.find(meld => meldRank(meld, trump) === top);
  return best === undefined ? [] : all.filter(({ seat }) => allied(seat, best.seat, players.length));
}

function collect(game: Game): Game {
  const { players, trick, trump } = game;
  const taker = holderIn(trick, trump);
  if (trump === null || taker === null) throw new Error('there is no trick to collect');
  if (players.every(({ won }) => won.length === 0)) game.declared = declarations(game, trick, trump);
  entry(players, taker.seat, 'player').won.push(...trick.map(({ card }) => card));
  Object.assign(game, { trick: [], turn: taker.seat, phase: 'play' });
  if (players.every(({ hand }) => hand.length === 0)) settle(game, trump, taker.seat);
  return game;
}

export function proceed(game: Game): Game {
  switch (game.phase) {
    case 'passed': return dealAgain(game);
    case 'taken': return collect(game);
    default: throw new Error(`nothing follows ${game.phase} by itself`);
  }
}
