import { aliveIn, lostBy, nextAlive } from '../game/alive.ts';
import { entry, refuse } from '../game/errors.ts';
import { leadersOf, single } from '../game/pairing.ts';
import { dealAgain } from './deal.ts';
import { worthOf } from './hands.ts';
import { type Barter, HAND, type Play } from './moves.ts';
import type { Game, Player } from './state.ts';

function show(game: Game): void {
  const lost = lostBy(game.players, seat => worthOf(entry(game.players, seat, 'player').hand).value);
  const aces = game.players.flatMap(({ hand }, seat) => (hand.length > 0 && worthOf(hand).shape === 'aces' ? [seat] : []));
  for (const seat of aces) entry(game.players, seat, 'player').lives += 1;
  game.result = { ...lost, aces };
  game.phase = 'shown';
}

function pass(game: Game, seat: number): void {
  const next = nextAlive(game, seat);
  if (next === game.knocker) show(game);
  else game.turn = next;
}

function barter(game: Game, seat: number, player: Player, { cards, take }: Barter): void {
  refuse(cards.length === 0 || cards.length !== take.length, 'scegli tante carte tue quante ne prendi dal monte');
  refuse(new Set(cards).size !== cards.length || cards.some(id => !player.hand.includes(id)), 'quella carta non è nella tua mano');
  refuse(new Set(take).size !== take.length || take.some(id => !game.monte.includes(id)), 'quella carta non è nel monte');
  player.hand = [...player.hand.filter(id => !cards.includes(id)), ...take];
  game.monte = game.monte.map(id => (take.includes(id) ? entry(cards, take.indexOf(id), 'card') : id));
  game.barter = { seat, cards: [...cards], take: [...take] };
  player.said = 'swaps';
  if (cards.length === HAND) knock(game, seat, player);
}

function knock(game: Game, seat: number, player: Player): void {
  if (game.knocker !== null) return;
  game.knocker = seat;
  player.said = 'knocks';
}

function peeked(game: Game, seat: number, player: Player, switching: boolean): void {
  if (switching) [player.hand, game.monte] = [game.monte, player.hand];
  player.said = switching ? 'switches' : 'keeps';
  game.phase = 'play';
  game.turn = nextAlive(game, seat);
}

export function perform(game: Game, seat: number, move: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse((game.phase !== 'play' && game.phase !== 'peek') || game.turn !== seat, 'non è il tuo turno');
  const player = entry(game.players, seat, 'player');
  const peeking = move.type === 'keep' || move.type === 'switch';
  refuse(game.phase === 'peek' && !peeking, 'prima scegli quali carte tenere');
  refuse(game.phase === 'play' && peeking, 'hai già scelto quali carte tenere');
  refuse(move.type === 'knock' && game.knocker !== null, 'ha già bussato qualcuno');
  refuse(move.type === 'rest' && game.knocker === null, 'devi cambiare almeno una carta, o bussare');
  game.barter = null;
  game.plays += 1;
  if (move.type === 'keep' || move.type === 'switch') {
    peeked(game, seat, player, move.type === 'switch');
    return game;
  }
  if (move.type === 'barter') barter(game, seat, player, move);
  else if (move.type === 'knock') knock(game, seat, player);
  else player.said = 'rests';
  pass(game, seat);
  return game;
}

export function proceed(game: Game): Game {
  if (game.phase !== 'shown') throw new Error('nothing is resting on this table');
  if (aliveIn(game.players).length > 1 && !game.last) return dealAgain(game);
  game.outcome = { winners: leadersOf(game.players.map(({ lives }) => lives), single) };
  game.phase = 'over';
  return game;
}
