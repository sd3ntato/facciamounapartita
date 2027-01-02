import { entry } from '../game/errors.ts';
import { shuffledAs } from '../game/random.ts';
import { IDS } from '../tarocchino/cards.ts';
import { burials, laying } from '../tarocchino/decide.ts';
import { bondIn } from '../terziglio/decide.ts';
import { BURIED, contractsOver, declining } from './calling.ts';
import { HAND } from './deal.ts';
import type { Contract, Play } from './moves.ts';
import { perform, proceed } from './play.ts';
import type { Game } from './state.ts';
import { type TableView, tableView } from './table.ts';

const DEALS = 24;
const WORTH = 4;

function playing(table: TableView, hand: readonly number[], seat: number): Play {
  if (table.phase === 'bury') return { type: 'bury', cards: burials(hand).slice(0, BURIED) };
  return { type: 'throw', card: laying({ ...table, bond: bondIn(table.best) }, hand, seat) };
}

function imagined({ players, dealer }: TableView, hand: readonly number[], seat: number, round: number): Game {
  const unseen = shuffledAs(IDS.filter(id => !hand.includes(id)), `${hand.join()} ${String(round)}`);
  const hands = players.map((_, other) => (other === seat ? [...hand] : unseen.splice(-HAND)));
  return {
    players: hands.map(cards => ({ hand: cards, won: [], tricks: 0, declared: null, said: null, score: 0 })),
    quick: true, round: 1, dealer, turn: seat, phase: 'call', best: null, stock: unseen, trick: [], catcher: null, outcome: null, ready: [],
  };
}

function earned(start: Game, seat: number, contract: Contract): number {
  let game = perform(start, seat, { type: 'bid', contract });
  while (game.phase !== 'over') {
    if (game.phase === 'taken') game = proceed(game);
    else if (game.phase === 'call') game = perform(game, game.turn, { type: declining(game.best) });
    else {
      const table = tableView(game, game.turn);
      game = perform(game, game.turn, playing(table, table.hand ?? [], game.turn));
    }
  }
  return entry(game.outcome?.changes ?? [], seat, 'change');
}

function speak(table: TableView, hand: readonly number[], seat: number): Play {
  const plans = contractsOver(table.best).map(contract => ({
    contract,
    worth: Array.from({ length: DEALS }, (_, round) => earned(imagined(table, hand, seat, round), seat, contract)).reduce((total, poste) => total + poste, 0) / DEALS,
  })).filter(({ worth }) => worth >= WORTH);
  const [first, ...others] = plans;
  if (first === undefined) return { type: declining(table.best) };
  return { type: 'bid', contract: others.reduce((best, plan) => (plan.worth > best.worth ? plan : best), first).contract };
}

export function decide(table: TableView, seat: number): Play {
  const { hand, phase } = table;
  if (hand === null) throw new Error('a bot cannot play without its hand');
  return phase === 'call' ? speak(table, hand, seat) : playing(table, hand, seat);
}
