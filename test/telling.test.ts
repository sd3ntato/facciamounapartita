import assert from 'node:assert/strict';
import test from 'node:test';
import { moveText } from '../src/client/review/telling.ts';
import { CUCU } from '../src/cucu/rules.ts';
import { shuffledAs } from '../src/game/random.ts';
import { SCOPA } from '../src/scopa/rules.ts';
import { STOPPA } from '../src/stoppa/rules.ts';

const naming = (id: number): string => `carta ${String(id)}`;
const shuffle = <T>(items: readonly T[]): T[] => shuffledAs(items, 'telling');

test('a bet is told with the words of the table', () => {
  const table = STOPPA.table(STOPPA.begin(3, false, shuffle), 0);
  const betting = (bet: number): typeof table => ({ ...table, players: table.players.map((player, seat) => ({ ...player, bet: seat === 1 ? bet : 0 })) });
  const told = (type: string, amount: number | null): readonly string[] => [0, 5].map(bet => moveText({ type, cards: [], amount }, 'you', naming, 'stoppa', betting(bet)));
  assert.deepEqual([told('raise', 5), told('pass', null), told('stay', null)], [['punti 5', 'rilanci di 5'], ['passi', 'lasci'], ['dici parola', 'vedi']]);
});

test('a large capture names the card played', () => {
  const table = SCOPA.table(SCOPA.begin(2, false, shuffle), 0);
  assert.equal(moveText({ type: 'lay', cards: [1, 2, 3, 4, 5], amount: null }, 'they', naming, 'scopa', table), 'gioca carta 1 e prende 4 carte');
});

test('the dealer of cucu draws instead of exchanging', () => {
  const table = CUCU.table(CUCU.begin(3, false, shuffle), 0);
  const trade = (dealer: number): string => moveText({ type: 'trade', cards: [], amount: null }, 'you', naming, 'cucu', { ...table, turn: 0, dealer });
  assert.deepEqual([trade(0), trade(1)], ['peschi una carta', 'scambi la carta']);
});
