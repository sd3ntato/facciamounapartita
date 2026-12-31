import assert from 'node:assert/strict';
import test from 'node:test';
import { QUINDICI } from '../src/scopa/rules.ts';
import { takes } from '../src/scopa/taking.ts';
import { repeated } from './support.ts';

const [DENARI, COPPE, SPADE] = [0, 1, 2];
const card = (rank: number, suit: number): number => suit * 10 + rank - 1;
const sorted = (cards: readonly number[]): number[] => [...cards].sort((a, b) => a - b);

test('in Scopa a 15 only the cards that make fifteen are taken', () => {
  const lying = [card(7, COPPE), card(8, COPPE), card(5, DENARI), card(3, SPADE)];
  assert.deepEqual(takes({ lying, matta: [] }, card(7, DENARI), 'scopa-a-15').map(sorted), [[card(8, COPPE)], [card(5, DENARI), card(3, SPADE)]].map(sorted));
  assert.deepEqual(takes({ lying: [card(4, COPPE)], matta: [] }, card(4, DENARI), 'scopa-a-15'), []);
});

test('bots play whole games of Scopa a 15 with two, three and four', () => {
  for (const seats of [2, 3, 4]) {
    const shuffle = repeated(`fifteen ${String(seats)}`);
    let game = QUINDICI.begin(seats, false, shuffle);
    for (let moves = 0; !QUINDICI.over(game); moves += 1) {
      assert.ok(moves < 5_000, 'the match never ends');
      const turn = QUINDICI.turn(game);
      if (QUINDICI.rest(game) !== null) game = QUINDICI.proceed(game);
      else game = turn === null ? QUINDICI.next(game, shuffle) : QUINDICI.play(game, turn, QUINDICI.decide(QUINDICI.table(game, turn), turn, []));
    }
    assert.ok(QUINDICI.winners(game).length > 0);
  }
});
