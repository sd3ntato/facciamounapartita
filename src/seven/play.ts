import { entry, refuse } from '../game/errors.ts';
import { foremost } from '../game/pairing.ts';
import { dealHand, isDeckSpent, seatsAfter, takeCard } from './deal.ts';
import type { Play } from './moves.ts';
import { beatsBank, halvesOf, isBust, isRoyal, TARGET } from './points.ts';
import { DOUBLE, mostFor } from './stakes.ts';
import type { Game, Phase, Player } from './state.ts';

const ASKED: Readonly<Partial<Record<Phase, string>>> = { stake: 'prima si punta', draw: 'hai già puntato', bank: 'il banco non punta' };
const PHASES: Readonly<Record<Play['type'], readonly Phase[]>> = { stake: ['stake'], more: ['draw', 'bank'], stay: ['draw', 'bank'] };

function changeOf({ stake, standing, hand }: Player, bank: readonly number[]): number {
  if (standing !== 'in') return -stake;
  return beatsBank(hand, bank) ? stake * (isRoyal(hand) ? DOUBLE : 1) : -stake;
}

function settle(game: Game): void {
  const { players, dealer } = game;
  const bank = entry(players, dealer, 'player');
  const changes = players.map((player, seat) => (seat === dealer ? 0 : changeOf(player, bank.hand)));
  changes[dealer] = -changes.reduce((sum, change) => sum + change, 0);
  players.forEach((player, seat) => {
    if (seat !== dealer && player.standing === 'bust') return;
    const change = entry(changes, seat, 'change');
    if (seat !== dealer) bank.chips -= change;
    player.chips += seat === dealer ? 0 : player.stake + change;
    if (isRoyal(player.hand)) player.royals += 1;
  });
  const royal = seatsAfter(game).find(seat => entry(changes, seat, 'change') > 0 && isRoyal(entry(players, seat, 'player').hand));
  game.result = { changes, heir: royal ?? null };
  game.phase = 'settled';
}

function advance(game: Game): void {
  const { players, dealer } = game;
  const next = seatsAfter(game).find(seat => entry(players, seat, 'player').standing === 'waiting');
  if (next !== undefined) {
    game.turn = next;
    game.phase = 'stake';
  } else if (seatsAfter(game).some(seat => entry(players, seat, 'player').standing === 'in')) {
    game.turn = dealer;
    game.phase = 'bank';
  } else settle(game);
}

function end(game: Game, player: Player): void {
  if (game.phase === 'bank') {
    settle(game);
    return;
  }
  player.standing = isBust(player.hand) ? 'bust' : 'in';
  if (player.standing === 'bust') entry(game.players, game.dealer, 'player').chips += player.stake;
  advance(game);
}

export function perform(game: Game, seat: number, play: Play): Game {
  const asked = ASKED[game.phase];
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(asked === undefined || game.turn !== seat, 'non è il tuo turno');
  refuse(!PHASES[play.type].includes(game.phase), asked ?? '');
  const player = entry(game.players, seat, 'player');
  switch (play.type) {
    case 'stake':
      refuse(play.chips > mostFor(game.players, game.dealer, seat), 'così è troppo: il banco non potrebbe pagare, o non hai abbastanza fiches');
      player.stake = play.chips;
      player.chips -= play.chips;
      game.phase = 'draw';
      return game;
    case 'more':
      takeCard(game, player);
      if (halvesOf(player.hand) >= TARGET) end(game, player);
      return game;
    case 'stay':
      end(game, player);
      return game;
  }
}

function finish(game: Game): void {
  const chips = game.players.map(player => player.chips);
  const ended = game.quick || game.round === game.players.length || chips.filter(left => left > 0).length < 2;
  game.outcome = { counts: game.players.map(({ royals, before, chips: now }) => ({ royals, change: now - before })), winners: ended ? foremost(chips) : [] };
  game.phase = ended ? 'over' : 'scored';
}

export function proceed(game: Game): Game {
  if (game.phase !== 'settled') throw new Error('nothing is resting on this table');
  game.gone.push(...game.players.flatMap(({ hand }) => hand));
  if (isDeckSpent(game) || game.players.filter(({ chips }) => chips > 0).length < 2) {
    finish(game);
    return game;
  }
  game.deal += 1;
  return dealHand(game, game.result?.heir ?? game.dealer);
}
