import { dealing } from '../scala40/deal.ts';

export const HAND = 10;

export const { newGame, nextHand, rematch } = dealing(HAND);
