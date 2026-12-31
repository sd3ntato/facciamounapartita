import { entry, refuse } from '../game/errors.ts';
import { playable } from '../tressette/cards.ts';
import { holder, ledIn, mustFollow } from '../tressette/play.ts';
import { ask, bid, bury, pass, pickUp, repay } from './calling.ts';
import { dealAgain } from './deal.ts';
import type { Play } from './moves.ts';
import { settle } from './score.ts';
import type { Game, Phase } from './state.ts';

const ASKED: Readonly<Partial<Record<Phase, string>>> = { call: 'prima si parla', ask: 'prima si chiede una carta', repay: 'prima si ridà una carta', bury: 'prima si scarta', play: 'adesso si gioca' };
const PHASES: Readonly<Record<Play['type'], Phase>> = { pass: 'call', bid: 'call', ask: 'ask', repay: 'repay', bury: 'bury', throw: 'play' };

function lay(game: Game, seat: number, id: number): void {
  const player = entry(game.players, seat, 'player');
  refuse(!player.hand.includes(id), 'quella carta non è nella tua mano');
  const rule = mustFollow(player.hand, game.trick);
  if (rule !== null) refuse(!playable(player.hand, ledIn(game.trick)).includes(id), rule);
  player.hand = player.hand.filter(other => other !== id);
  game.trick.push({ seat, card: id });
  if (game.trick.length === game.players.length) game.phase = 'taken';
  else game.turn = (seat + 1) % game.players.length;
}

export function perform(game: Game, seat: number, play: Play): Game {
  const asked = ASKED[game.phase];
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(asked === undefined || game.turn !== seat, 'non è il tuo turno');
  refuse(PHASES[play.type] !== game.phase, asked ?? '');
  switch (play.type) {
    case 'pass': pass(game, seat); break;
    case 'bid': bid(game, seat, play.contract); break;
    case 'ask': ask(game, seat, play.card); break;
    case 'repay': repay(game, seat, play.card); break;
    case 'bury': bury(game, seat, play.cards); break;
    case 'throw': lay(game, seat, play.card);
  }
  return game;
}

function collect(game: Game): Game {
  const taker = holder(game.trick);
  if (taker === null) throw new Error('there is no trick to collect');
  entry(game.players, taker.seat, 'player').won.push(...game.trick.map(({ card }) => card));
  game.trick = [];
  game.turn = taker.seat;
  if (game.players.every(({ hand }) => hand.length === 0)) settle(game, taker.seat);
  else game.phase = 'play';
  return game;
}

export function proceed(game: Game): Game {
  switch (game.phase) {
    case 'passed': return dealAgain(game);
    case 'monte': return pickUp(game);
    case 'taken': return collect(game);
    default: throw new Error('nothing is resting on this table');
  }
}
