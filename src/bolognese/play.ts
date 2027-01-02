import { entry, refuse } from '../game/errors.ts';
import { FOOL } from '../tarocchino/cards.ts';
import { gather, lay, setAside } from '../tarocchino/play.ts';
import { bid, BURIED, decline } from './calling.ts';
import { dealAgain } from './deal.ts';
import type { Play } from './moves.ts';
import { settle } from './score.ts';
import type { Game, Phase } from './state.ts';

const ASKED: Readonly<Partial<Record<Phase, string>>> = { call: 'prima si parla', bury: 'prima si scarta', play: 'adesso si gioca' };
const PHASES: Readonly<Record<Play['type'], Phase>> = { pass: 'call', allow: 'call', bid: 'call', bury: 'bury', throw: 'play' };

function bury(game: Game, seat: number, cards: readonly number[]): void {
  setAside(entry(game.players, seat, 'player'), cards, BURIED);
  Object.assign(game, { stock: [...cards], phase: 'play', turn: (seat + 1) % game.players.length });
}

export function perform(game: Game, seat: number, play: Play): Game {
  const asked = ASKED[game.phase];
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(asked === undefined || game.turn !== seat, 'non è il tuo turno');
  refuse(PHASES[play.type] !== game.phase, asked ?? '');
  switch (play.type) {
    case 'pass':
    case 'allow': decline(game, seat, play.type); break;
    case 'bid': bid(game, seat, play.contract); break;
    case 'bury': bury(game, seat, play.cards); break;
    case 'throw': if (lay(game, seat, play.card)) game.phase = 'taken';
  }
  return game;
}

function collect(game: Game): Game {
  const courted = game.trick.some(({ card }) => card === FOOL);
  const taker = gather(game);
  if (courted) game.catcher = taker;
  if (game.players.every(({ hand }) => hand.length === 0)) settle(game, taker);
  else game.phase = 'play';
  return game;
}

export function proceed(game: Game): Game {
  switch (game.phase) {
    case 'passed': return dealAgain(game);
    case 'taken': return collect(game);
    default: throw new Error('nothing is resting on this table');
  }
}
