import { holderOf } from '../briscola/weighing.ts';
import { entry, refuse } from '../game/errors.ts';
import { card } from '../game/neapolitan.ts';
import type { Thrown } from '../game/trick.ts';
import { call, name, pass, raise } from './calling.ts';
import { dealAgain } from './deal.ts';
import type { Play } from './moves.ts';
import { settle } from './score.ts';
import type { Game, Phase } from './state.ts';

const ASKED: Readonly<Partial<Record<Phase, string>>> = { call: 'prima si chiama', name: 'prima si sceglie il seme', play: 'la chiamata è finita' };

function phaseOf(play: Play): Phase {
  if (play.type === 'throw') return 'play';
  return play.type === 'name' ? 'name' : 'call';
}

export function takerIn({ trick, called }: Pick<Game, 'trick' | 'called'>): Thrown | null {
  return called === null ? null : holderOf(trick, card(called).suit);
}

function lay(game: Game, seat: number, id: number): void {
  const player = entry(game.players, seat, 'player');
  refuse(!player.hand.includes(id), 'quella carta non è nella tua mano');
  player.hand = player.hand.filter(other => other !== id);
  game.trick.push({ seat, card: id });
  if (game.trick.length === game.players.length) game.phase = 'taken';
  else game.turn = (seat + 1) % game.players.length;
}

export function perform(game: Game, seat: number, play: Play): Game {
  const asked = ASKED[game.phase];
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(asked === undefined || game.turn !== seat, 'non è il tuo turno');
  refuse(phaseOf(play) !== game.phase, asked ?? '');
  switch (play.type) {
    case 'pass': pass(game, seat); break;
    case 'call': call(game, seat, play.rank); break;
    case 'raise': raise(game, seat, play.by); break;
    case 'name': name(game, play.suit); break;
    case 'throw': lay(game, seat, play.card);
  }
  return game;
}

function collect(game: Game): Game {
  const taker = takerIn(game);
  if (taker === null) throw new Error('there is no trick to collect');
  entry(game.players, taker.seat, 'player').won.push(...game.trick.map(thrown => thrown.card));
  game.trick = [];
  game.turn = taker.seat;
  if (game.players.every(({ hand }) => hand.length === 0)) settle(game);
  else game.phase = 'play';
  return game;
}

export function proceed(game: Game): Game {
  if (game.phase === 'passed') return dealAgain(game);
  if (game.phase === 'taken') return collect(game);
  throw new Error('nothing is resting on this table');
}
