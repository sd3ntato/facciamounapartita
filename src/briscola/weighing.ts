import { best } from '../game/best.ts';
import { card, type Suit } from '../game/neapolitan.ts';
import type { Bond } from '../game/pairing.ts';
import { rivalsAfter, takerOf, type Thrown } from '../game/trick.ts';
import { beats, strength, worth } from './cards.ts';

const TRUMP_KEPT = 3;
const POINTS_KEPT = 2;
const TRUMP_BEATEN = 0.25;
const PLAIN_BEATEN = 0.6;

export interface Stance {
  readonly trick: readonly Thrown[];
  readonly trump: Suit;
  readonly seats: number;
  readonly bond: Bond;
  readonly saving: boolean;
}

export function holderOf(trick: readonly Thrown[], trump: Suit): Thrown | null {
  return takerOf(trick, (challenger, held) => beats(challenger, held, trump));
}

function kept(id: number, { trump, saving }: Stance): number {
  return card(id).suit === trump && saving ? TRUMP_KEPT + POINTS_KEPT * worth(id) : 0;
}

function lasting(id: number, trump: Suit, rivals: number): number {
  const beaten = card(id).suit === trump ? TRUMP_BEATEN * (1 - worth(id) / worth(0)) : PLAIN_BEATEN;
  return (1 - beaten) ** rivals;
}

function value(id: number, stance: Stance, seat: number): number {
  const { trick, trump, seats, bond } = stance;
  const held = holderOf(trick, trump);
  const leads = held === null || beats(id, held.card, trump);
  const winning = leads ? id : held.card;
  const ours = leads || bond(seat, held.seat, seats);
  const stake = trick.reduce((total, thrown) => total + worth(thrown.card), worth(id));
  const chance = ours ? lasting(winning, trump, rivalsAfter(trick, seat, seats, bond)) : 0;
  return (2 * chance - 1) * stake - kept(id, stance);
}

export function throwFrom(hand: readonly number[] | null, stance: Stance, seat: number): number {
  const chosen = best([...hand ?? []].sort((a, b) => strength(a) - strength(b)), id => value(id, stance, seat));
  if (chosen === null) throw new Error('a bot cannot play without its hand');
  return chosen;
}
