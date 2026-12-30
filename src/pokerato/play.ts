import { ceilingOf, contenders, nextBetter, stake, topOf } from '../game/betting.ts';
import { entry, refuse } from '../game/errors.ts';
import { isJoker } from '../game/french.ts';
import { leadersOf, single } from '../game/pairing.ts';
import { perform as performRamino } from '../ramino/perform.ts';
import { following } from '../scala40/turns.ts';
import type { Bet, Play } from './moves.ts';
import { ENTRY, extraFor, potOf, ROUNDS } from './stakes.ts';
import type { Game } from './state.ts';

function settle(game: Game, closer: number | null, folded: boolean): void {
  const { players, laid, quick, round } = game;
  const extra = closer === null || folded ? 0 : extraFor(laid.melds.length, !laid.melds.some(({ cards }) => cards.some(isJoker)));
  const pot = potOf(players);
  if (closer === null) for (const player of players) player.chips += ENTRY + player.bet;
  else {
    const winner = entry(players, closer, 'player');
    winner.chips += pot;
    for (const seat of contenders(players).filter(other => other !== closer)) {
      const player = entry(players, seat, 'player');
      const owed = Math.min(player.chips, extra * (ENTRY + player.bet));
      player.chips -= owed;
      winner.chips += owed;
    }
  }
  const chips = players.map(player => player.chips);
  const over = quick || round === ROUNDS || chips.some(left => left < ENTRY);
  game.outcome = { closer, folded, extra, changes: players.map(player => player.chips - player.before), winners: over ? leadersOf(chips, single) : [] };
  game.phase = over ? 'over' : 'scored';
}

function advance(game: Game, seat: number): void {
  const { players, laid } = game;
  const [only, ...others] = contenders(players);
  if (only !== undefined && others.length === 0) {
    settle(game, only, true);
    return;
  }
  const next = nextBetter(players, seat);
  if (next !== null) {
    game.turn = next;
    return;
  }
  laid.players.forEach((held, other) => { held.out = entry(players, other, 'player').standing === 'out'; });
  laid.turn = following(laid.players, laid.dealer);
  game.turn = laid.turn;
  game.phase = laid.phase;
}

function bet(game: Game, seat: number, play: Bet): void {
  const player = entry(game.players, seat, 'player');
  const top = topOf(game.players);
  switch (play.type) {
    case 'pass': player.standing = 'out'; break;
    case 'stay':
      refuse(top === 0, 'non ha ancora puntato nessuno');
      stake(player, top);
      break;
    case 'raise':
      refuse(top + play.by > ceilingOf(game.players), 'così è troppo: qualcuno non potrebbe vedere');
      stake(player, top + play.by);
  }
  advance(game, seat);
}

function isBet(play: Play): play is Bet {
  return play.type === 'pass' || play.type === 'stay' || play.type === 'raise';
}

export function perform(game: Game, seat: number, play: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  if (isBet(play)) {
    refuse(game.phase !== 'bet', 'le puntate sono finite');
    refuse(game.turn !== seat, 'non è il tuo turno');
    bet(game, seat, play);
    return game;
  }
  refuse(game.phase === 'bet', 'prima si punta');
  game.laid = performRamino(game.laid, seat, play);
  game.turn = game.laid.turn;
  if (game.laid.outcome === null) game.phase = game.laid.phase;
  else settle(game, game.laid.outcome.closer, false);
  return game;
}
