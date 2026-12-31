import { refuse } from '../game/errors.ts';
import { bet, contend, pay } from './betting.ts';
import { share } from './deal.ts';
import type { Play } from './moves.ts';
import { beginRun, follow, openRun } from './run.ts';
import { isBig } from './stakes.ts';
import type { Game } from './state.ts';

export function perform(game: Game, seat: number, play: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse((game.phase !== 'bet' && game.phase !== 'open') || game.turn !== seat, 'non è il tuo turno');
  refuse(play.type === 'open' && game.phase === 'bet', 'prima si punta');
  refuse(play.type !== 'open' && game.phase === 'open', 'le puntate sono finite');
  if (play.type === 'open') openRun(game, seat, play.card);
  else bet(game, seat, play);
  return game;
}

function afterPot(game: Game): void {
  pay(game);
  if (isBig(game.contest)) {
    game.award = null;
    for (const player of game.players) player.bet = 0;
    beginRun(game);
    return;
  }
  game.contest += 1;
  if (!isBig(game.contest)) share(game);
  contend(game);
}

export function proceed(game: Game): Game {
  if (game.phase === 'run') follow(game);
  else if (game.phase === 'shown') afterPot(game);
  else throw new Error('nothing is resting on this table');
  return game;
}
