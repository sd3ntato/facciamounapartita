import { entry, refuse } from '../game/errors.ts';
import { type Contract, CONTRACTS } from './moves.ts';
import type { Best, Game } from './state.ts';

export const BURIED = 8;

export function contractsOver(best: Best | null): Contract[] {
  return CONTRACTS.slice(best === null ? 0 : CONTRACTS.indexOf(best.contract) + 1);
}

export function declining(best: Best | null): 'pass' | 'allow' {
  return best === null ? 'pass' : 'allow';
}

function pickUp(game: Game, seat: number): void {
  entry(game.players, seat, 'player').hand.push(...game.stock);
  Object.assign(game, { stock: [], turn: seat, phase: 'bury' });
}

function advance(game: Game, seat: number): void {
  const next = (seat + 1) % game.players.length;
  if (game.best === null && seat === game.dealer) game.phase = 'passed';
  else if (game.best?.seat === next) pickUp(game, next);
  else game.turn = next;
}

export function decline(game: Game, seat: number, type: 'pass' | 'allow'): void {
  refuse(type !== declining(game.best), type === 'pass' ? 'puoi dire va bene o faccio di mio' : 'nessuno ha chiesto il pozzo');
  entry(game.players, seat, 'player').said = type === 'pass' ? 'passo' : 'va bene';
  advance(game, seat);
}

export function bid(game: Game, seat: number, contract: Contract): void {
  refuse(!contractsOver(game.best).includes(contract), 'puoi dire va bene o faccio di mio');
  game.best = { seat, contract };
  entry(game.players, seat, 'player').said = contract;
  if (contract === 'asking') advance(game, seat);
  else Object.assign(game, { phase: 'play', turn: (game.dealer + 1) % game.players.length });
}
