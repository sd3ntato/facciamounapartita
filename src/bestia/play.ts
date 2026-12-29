import { holderOf } from '../briscola/weighing.ts';
import { entry, refuse } from '../game/errors.ts';
import { card, suitName } from '../game/neapolitan.ts';
import { foremost } from '../game/pairing.ts';
import type { Thrown } from '../game/trick.ts';
import { dealAgain } from './deal.ts';
import type { Play } from './moves.ts';
import { HAND, owedOn, ROUNDS, shareOf } from './stakes.ts';
import type { Game, Phase, Player, Standing } from './state.ts';

interface Owing {
  readonly hand: readonly number[];
  readonly trick: readonly Thrown[];
  readonly trump: number;
}

const ASKED: Readonly<Partial<Record<Phase, string>>> = { speak: 'prima si dice se si gioca', offer: 'prima si cambiano le carte', play: 'le carte sono già in gioco' };
const PHASES: Readonly<Record<Play['type'], readonly Phase[]>> = { enter: ['speak'], pass: ['speak', 'offer'], change: ['offer'], throw: ['play'] };

export function takerIn({ trick, trump }: Omit<Owing, 'hand'>): Thrown | null {
  return holderOf(trick, card(trump).suit);
}

function suited(hand: readonly number[], like: number): number[] {
  return hand.filter(id => card(id).suit === card(like).suit);
}

export function allowed({ hand, trick, trump }: Owing): readonly number[] {
  const [led] = trick;
  if (led === undefined) return hand;
  const following = suited(hand, led.card);
  if (following.length > 0) return following;
  const trumps = suited(hand, trump);
  return trumps.length > 0 ? trumps : hand;
}

export function duty({ hand, trick, trump }: Owing): string | null {
  const [led] = trick;
  if (led === undefined) return null;
  if (suited(hand, led.card).length > 0) return `devi rispondere a ${suitName(card(led.card).suit)}`;
  return suited(hand, trump).length > 0 ? `non hai ${suitName(card(led.card).suit)}: devi giocare una briscola` : null;
}

export function seatsWith(players: readonly Pick<Player, 'standing'>[], dealer: number, standing: Standing): number[] {
  return players.map((_, step) => (dealer + step + 1) % players.length).filter(seat => players[seat]?.standing === standing);
}

function settle(game: Game, gainOf: (player: Player, seat: number) => number, fallen: readonly number[]): void {
  const { players, pot } = game;
  const changes = players.map((player, seat) => (fallen.includes(seat) ? -Math.min(player.chips, owedOn(pot)) : gainOf(player, seat)));
  players.forEach((player, seat) => {
    player.chips += entry(changes, seat, 'change');
    if (fallen.includes(seat)) player.falls += 1;
  });
  game.pot -= changes.reduce((sum, chips) => sum + chips, 0);
  game.result = { changes, fallen };
  game.phase = 'settled';
}

function begin(game: Game): void {
  const { players, dealer, pot } = game;
  const playing = seatsWith(players, dealer, 'in');
  const [first, ...others] = playing;
  if (first === undefined) {
    settle(game, () => 0, []);
    return;
  }
  if (others.length === 0) {
    settle(game, (_, seat) => (seat === first ? pot : 0), []);
    return;
  }
  game.phase = 'play';
  game.turn = first;
}

function advance(game: Game): void {
  const [waiting] = seatsWith(game.players, game.dealer, 'waiting');
  const [passed] = seatsWith(game.players, game.dealer, 'passed');
  if (waiting === undefined && passed === undefined) {
    begin(game);
    return;
  }
  game.phase = waiting === undefined ? 'offer' : 'speak';
  game.turn = waiting ?? passed ?? 0;
}

function change(game: Game, player: Player): void {
  const fresh = game.stock.splice(-HAND);
  game.stock.unshift(...player.hand);
  Object.assign(player, { hand: fresh, standing: 'in', changed: true });
}

function lay(game: Game, seat: number, id: number): void {
  const player = entry(game.players, seat, 'player');
  refuse(!player.hand.includes(id), 'quella carta non è nella tua mano');
  const owing = { hand: player.hand, trick: game.trick, trump: game.trump };
  refuse(!allowed(owing).includes(id), duty(owing) ?? '');
  player.hand = player.hand.filter(other => other !== id);
  game.trick.push({ seat, card: id });
  const playing = seatsWith(game.players, seat, 'in');
  if (game.trick.length === playing.length) game.phase = 'taken';
  else game.turn = entry(playing, 0, 'seat');
}

export function perform(game: Game, seat: number, play: Play): Game {
  const asked = ASKED[game.phase];
  refuse(game.phase === 'over', 'la partita è finita');
  refuse(asked === undefined || game.turn !== seat, 'non è il tuo turno');
  refuse(!PHASES[play.type].includes(game.phase), asked ?? '');
  const player = entry(game.players, seat, 'player');
  switch (play.type) {
    case 'throw': lay(game, seat, play.card); return game;
    case 'enter': player.standing = 'in'; break;
    case 'pass': player.standing = player.standing === 'waiting' ? 'passed' : 'out'; break;
    case 'change': change(game, player);
  }
  advance(game);
  return game;
}

function collect(game: Game): void {
  const taker = takerIn(game);
  if (taker === null) throw new Error('there is no trick to collect');
  entry(game.players, taker.seat, 'player').tricks += 1;
  game.gone.push(...game.trick.map(thrown => thrown.card));
  game.trick = [];
  game.turn = taker.seat;
  game.phase = 'play';
  const playing = seatsWith(game.players, game.dealer, 'in');
  if (game.gone.length < HAND * playing.length) return;
  const share = shareOf(game.pot);
  settle(game, ({ tricks }) => tricks * share, playing.filter(seat => game.players[seat]?.tricks === 0));
}

function finish(game: Game): void {
  const chips = game.players.map(player => player.chips);
  const ended = game.quick || game.round === ROUNDS;
  game.outcome = { counts: game.players.map(({ falls, before }, seat) => ({ falls, change: entry(chips, seat, 'chips') - before })), winners: ended ? foremost(chips) : [] };
  game.phase = ended ? 'over' : 'scored';
}

export function proceed(game: Game): Game {
  if (game.phase === 'taken') collect(game);
  else if (game.phase !== 'settled') throw new Error('nothing is resting on this table');
  else if (game.deal < game.players.length) return dealAgain(game);
  else finish(game);
  return game;
}
