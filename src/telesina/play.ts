import { entry, refuse } from '../game/errors.ts';
import { leadersOf, single } from '../game/pairing.ts';
import { bet, dealOn } from './betting.ts';
import { ENTRY, ROUNDS } from './deal.ts';
import type { Play } from './moves.ts';
import type { Game } from './state.ts';

export function perform(game: Game, seat: number, play: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(game.phase !== 'bet' || game.turn !== seat, 'non è il tuo turno');
  bet(game, seat, play);
  return game;
}

function pay(game: Game): void {
  const { award, players, quick, round } = game;
  if (award === null) throw new Error('there is no pot to pay');
  entry(players, award.seat, 'player').chips += award.chips;
  game.pot = 0;
  const chips = players.map(player => player.chips);
  const over = quick || round === ROUNDS || chips.some(left => left < ENTRY);
  game.outcome = { changes: players.map(({ chips: now, before }) => now - before), winners: over ? leadersOf(chips, single) : [] };
  game.phase = over ? 'over' : 'scored';
}

export function proceed(game: Game): Game {
  if (game.phase === 'gather') dealOn(game);
  else if (game.phase === 'shown') pay(game);
  else throw new Error('nothing is resting on this table');
  return game;
}
