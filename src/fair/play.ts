import { entry, refuse } from '../game/errors.ts';
import { leadersOf, single } from '../game/pairing.ts';
import { after, handOver, leave, offer, openLot, raise } from './auction.ts';
import { groupAt, isMarket, LOSERS, prizesOf } from './course.ts';
import type { Play } from './moves.ts';
import type { Game, Prize } from './state.ts';

function draw(game: Game): void {
  game.fresh = game.draws.slice(game.drawn, game.drawn + groupAt(game.drawn));
  game.phase = 'drawn';
  if (game.drawn >= LOSERS) award(game);
  game.drawn += game.fresh.length;
}

function award(game: Game): void {
  const card = entry(game.fresh, 0, 'figure');
  const chips = entry(prizesOf(game.pot), game.drawn - LOSERS, 'prize');
  const at = game.players.findIndex(({ hand }) => hand.includes(card));
  const prize: Prize = { card, chips, seat: at < 0 ? null : at };
  game.prizes.push(prize);
  if (prize.seat !== null) entry(game.players, prize.seat, 'player').chips += chips;
}

function discard({ players, fresh }: Game): void {
  for (const player of players) player.hand = player.hand.filter(id => !fresh.includes(id));
}

function askNext(game: Game): void {
  const next = game.asking.shift();
  if (next === undefined) {
    draw(game);
    return;
  }
  game.phase = 'market';
  game.turn = next;
}

function openMarket(game: Game): void {
  game.fresh = [];
  game.asking = after(game.dealer, game.players.length).filter(seat => entry(game.players, seat, 'player').hand.length > 0);
  askNext(game);
}

export function perform(game: Game, seat: number, play: Play): Game {
  refuse(game.phase === 'over', 'la partita è finita');
  refuse((game.phase !== 'bid' && game.phase !== 'market') || game.turn !== seat, 'non è il tuo turno');
  refuse(play.type === 'offer' && game.phase === 'bid', 'adesso si compra');
  refuse(play.type === 'raise' && game.phase === 'market', 'non c’è niente all’asta');
  switch (play.type) {
    case 'offer': offer(game, seat, play.card); break;
    case 'raise': raise(game, seat, play.by); break;
    case 'pass': {
      if (game.phase === 'bid') leave(game, seat);
      else askNext(game);
    }
  }
  return game;
}

export function proceed(game: Game): Game {
  if (game.phase === 'sold') {
    handOver(game);
    if (game.drawn > 0) askNext(game);
    else if (game.stock.length > 0) openLot(game);
    else draw(game);
  } else if (game.phase === 'drawn') {
    if (game.drawn <= LOSERS) discard(game);
    if (game.drawn === game.draws.length) {
      game.outcome = { winners: leadersOf(game.players.map(({ chips }) => chips), single) };
      game.phase = 'over';
    } else if (isMarket(game.drawn)) openMarket(game);
    else draw(game);
  } else throw new Error('nothing is resting on this table');
  return game;
}
