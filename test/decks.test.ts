import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { allWon, condition, DECKS, deckNamed, deckWon, isOpen } from '../src/client/decks.ts';

function open(streak: Parameters<typeof isOpen>[1]): number {
  return DECKS.filter(deck => isOpen(deck, streak)).length;
}

test('every deck has its forty cards', () => {
  for (const { folder } of DECKS) assert.equal(readdirSync(`site/${folder}`).length, 40, folder);
});

test('decks open with the account and with the days in a row', () => {
  assert.deepEqual([null, 0, 1, 2, 3, 9].map(best => open(best === null ? null : { days: 1, best })), [7, 8, 8, 9, 10, 10]);
  assert.deepEqual([allWon({ days: 0, best: 2 }), allWon({ days: 0, best: 3 })], [false, true]);
});

test('a deck is won only on the day that opens it', () => {
  const won = (before: number, best: number): string | undefined => deckWon(before, { days: best, best })?.folder;
  assert.deepEqual([won(0, 1), won(1, 2), won(2, 2), won(2, 3), won(3, 4)], [undefined, 'piacentine-farnese', undefined, 'siciliane-notte', undefined]);
});

test('a locked deck says what it takes', () => {
  const told = (folder: string, signed: boolean): string => {
    const deck = deckNamed(folder);
    assert.ok(deck !== null);
    return condition(deck, signed);
  };
  assert.deepEqual([told('siciliane-maiolica', false), told('piacentine-farnese', false), told('siciliane-notte', true)], ['accedi', 'accedi e gioca 2 giorni di fila', 'gioca 3 giorni di fila']);
});
