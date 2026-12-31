import { afterDealer } from '../game/betting.ts';
import { entry, present, refuse } from '../game/errors.ts';
import { card } from '../game/neapolitan.ts';
import { leadersOf, single } from '../game/pairing.ts';
import { dealAgain, dealsIn, laneFor, solventFrom } from './deal.ts';
import type { Play } from './moves.ts';
import type { Fate, Game, Lane } from './state.ts';

const HIGHEST_STAKE = 10;

interface Staked {
  readonly fate: Fate;
  readonly bets: readonly number[];
}

interface Staking {
  readonly players: readonly { readonly chips: number }[];
  readonly lanes: readonly Staked[];
  readonly dealer: number;
}

function totalOf(lanes: readonly Staked[]): number {
  return lanes.filter(({ fate }) => fate === 'open').flatMap(({ bets }) => bets).reduce((sum, chips) => sum + chips, 0);
}

export function mostFor({ players, lanes, dealer }: Staking, seat: number): number {
  return Math.min(HIGHEST_STAKE, entry(players, seat, 'player').chips, entry(players, dealer, 'player').chips - totalOf(lanes));
}

function nextTurn(game: Game): void {
  const next = afterDealer(game).find(seat => seat !== game.dealer && entry(game.players, seat, 'player').said === null && mostFor(game, seat) > 0);
  if (next === undefined) game.phase = 'turning';
  else game.turn = next;
}

export function perform(game: Game, seat: number, play: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(game.phase !== 'stake' || game.turn !== seat, 'non è il tuo turno');
  const player = entry(game.players, seat, 'player');
  if (play.type === 'stake') {
    const lane = present(game.lanes.find(({ card: id, fate }) => id === play.card && fate === 'open'), 'su quella carta non si può puntare');
    refuse(play.chips > mostFor(game, seat), 'così è troppo: il banco non potrebbe pagare, o non hai abbastanza fiches');
    lane.bets[seat] = entry(lane.bets, seat, 'bet') + play.chips;
    player.chips -= play.chips;
  }
  player.said = play.type === 'stake' ? play.chips : 0;
  nextTurn(game);
  return game;
}

function close(game: Game, lane: Lane, fate: Exclude<Fate, 'open'>): void {
  const bank = entry(game.players, game.dealer, 'player');
  lane.fate = fate;
  lane.bets.forEach((chips, seat) => {
    if (fate === 'lost') bank.chips += chips;
    else {
      bank.chips -= chips;
      entry(game.players, seat, 'player').chips += 2 * chips;
    }
  });
}

function settle(game: Game, passes: boolean): void {
  for (const lane of game.lanes.filter(({ fate }) => fate === 'open')) lane.bets.forEach((chips, seat) => { entry(game.players, seat, 'player').chips += chips; });
  game.result = { changes: game.players.map(({ chips }, seat) => chips - entry(game.before, seat, 'chips')), passes };
  game.phase = 'settled';
}

function matching(game: Game, id: number): Lane | undefined {
  return game.lanes.find(lane => card(lane.card).rank === card(id).rank);
}

function turnCard(game: Game): Game {
  const id = game.stock.pop();
  if (id === undefined) throw new Error('there is nothing left to turn');
  game.drawn += 1;
  const lane = matching(game, id);
  const { bank } = game;
  const banking = bank === null;
  if (banking) game.bank = id;
  if (lane?.fate === 'open') {
    close(game, lane, 'lost');
    game.event = 'lost';
    if (!banking) game.gone.push(id);
    if (banking || game.lanes.every(({ fate }) => fate !== 'open')) settle(game, banking);
  } else if (banking) {
    game.event = 'bank';
  } else if (card(id).rank === card(bank).rank) {
    game.event = 'paid';
    game.gone.push(id);
    for (const open of game.lanes.filter(({ fate }) => fate === 'open')) close(game, open, 'paid');
    settle(game, true);
  } else if (lane !== undefined) {
    game.event = 'dead';
    game.gone.push(id);
  } else {
    game.event = 'opened';
    game.lanes.push(laneFor(id, game.players.length));
    for (const player of game.players) player.said = null;
    game.phase = 'stake';
    nextTurn(game);
  }
  return game;
}

function isBroke({ players }: Game): boolean {
  return players.filter(({ chips }) => chips > 0).length < 2;
}

export function proceed(game: Game): Game {
  if (game.phase === 'turning') return turnCard(game);
  if (game.phase !== 'settled') throw new Error('nothing is resting on this table');
  if (game.last || game.deal >= dealsIn(game) || isBroke(game)) {
    game.outcome = { winners: leadersOf(game.players.map(({ chips }) => chips), single) };
    game.phase = 'over';
    return game;
  }
  game.dealer = solventFrom(game, game.dealer + (game.result?.passes === true ? 1 : 0));
  return dealAgain(game);
}
