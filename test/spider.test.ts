import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shuffledAs } from '../src/game/random.ts';
import { bestMove, CARDS, type Column, DEAL, dealable, fits, isStuck, isWon, laidOut, type Level, type Move, moved, runOf, shownAs, type Spider } from '../src/solitaire/spider.ts';
import { dealt, deckOf, WINNABLE } from '../src/solitaire/winnable.ts';

const ONE_SUIT_WON = `
  216 629 932 912 312 613 266 713 913 013 518 aaa 517 516 514 624 673 114 114 119 116 623 518 aaa 413 aaa 331 149 951 164 473 478 881 197 7a8
  aaa 814 428 821 827 815 813 418 736 827 320 733 137 750 210 aaa 516 662 612 422 712 522 714 716 628 618 718 714 918 439 218 948 8b2 912 819
  211 312 123 411 129 339 319 229 513 511 519 214 211 214 014 120 0b2 014 013 012 011 330 044 2c0 124 914 014 4c0
`;
const TWO_SUITS_WON = `
  113 817 328 831 813 811 211 611 214 428 aaa 314 328 027 738 728 018 916 913 914 915 914 714 014 aaa 715 917 419 924 610 316 624 814 724 719
  aaa 814 218 913 910 724 613 516 210 522 523 623 236 217 214 514 635 618 614 014 710 217 210 110 112 711 124 461 377 329 aaa 711 773 015 043
  3c8 211 522 135 113 119 115 415 325 225 317 513 510 021 aaa 330 114 614 619 136 436 678 426 884 490 526 039 016 018 417 418 418 419 214 219
  978 928 426 687 7a9 719
`;

function lying(columns: Record<number, Column>, level: Level, stock: number[]): Spider {
  return { level, columns: Array.from({ length: 10 }, (_, index) => columns[index] ?? { cards: [], covered: 0 }), stock, done: [] };
}

function open(...cards: number[]): Column {
  return { cards, covered: 0 };
}

function movesOf(text: string): Move[] {
  return text.trim().split(/\s+/u).map(word => {
    const [from, count, to] = Array.from(word, digit => Number.parseInt(digit, 16));
    if (from === undefined || count === undefined || to === undefined) throw new Error(`${word} is not a move`);
    return { from, count, to };
  });
}

test('fifty-four cards are dealt on ten columns, only the last of each is open', () => {
  const { columns, stock, done } = laidOut(CARDS, 4);
  assert.deepEqual(columns.map(({ cards }) => cards.length), [6, 6, 6, 6, 5, 5, 5, 5, 5, 5]);
  assert.ok(columns.every(({ cards, covered }) => covered === cards.length - 1));
  assert.deepEqual([stock.length, done.length], [50, 0]);
});

test('with fewer suits the same cards are shown in the suits that are played', () => {
  assert.deepEqual([1, 2, 4].map(level => new Set(CARDS.map(id => shownAs(id, level as Level).suit)).size), [1, 2, 4]);
  assert.ok(CARDS.every(id => shownAs(id, 1).rank === shownAs(id, 4).rank));
});

test('a card goes on any suit one up, only one suit moves together, and anything goes on an empty column', () => {
  const table = lying({ 0: open(7), 1: open(21, 6), 2: open(8, 7, 6), 3: open(20) }, 4, []);
  assert.equal(fits(table, { from: 1, count: 1, to: 0 }), true);
  assert.equal(fits(table, { from: 1, count: 1, to: 3 }), true);
  assert.equal(fits(table, { from: 0, count: 1, to: 1 }), false);
  assert.equal(fits(table, { from: 1, count: 2, to: 5 }), false);
  assert.equal(fits(table, { from: 2, count: 3, to: 5 }), true);
  assert.equal(fits(table, { from: 5, count: 1, to: 0 }), false);
  assert.equal(fits(table, { from: 0, count: 1, to: 0 }), false);
  assert.deepEqual(bestMove(table, 1, 1), { from: 1, count: 1, to: 0 });
  assert.equal(bestMove(table, 0, 1), null);
  assert.throws(() => moved(table, { from: 0, count: 1, to: 1 }));
});

test('the card under the one that leaves is turned', () => {
  const table = lying({ 0: { cards: [30, 31, 6], covered: 2 }, 1: open(7) }, 4, []);
  const { columns } = moved(table, { from: 0, count: 1, to: 1 });
  assert.deepEqual(columns.slice(0, 2), [{ cards: [30, 31], covered: 1 }, open(7, 6)]);
});

test('a covered card never counts in a run', () => {
  assert.equal(runOf({ level: 4 }, { cards: [8, 7, 6], covered: 1 }), 2);
});

test('a whole suit leaves the table, also when the stock completes it', () => {
  const suit = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  const table = lying({ 0: open(40, ...suit), 1: open(0) }, 4, []);
  const after = moved(table, { from: 1, count: 1, to: 0 });
  assert.deepEqual([after.columns[0], after.done], [open(40), [0]]);
  const full = Object.fromEntries(Array.from({ length: 10 }, (_, index) => [index, index === 0 ? open(...suit) : open(20 + index)]));
  assert.deepEqual(moved(lying(full, 4, [0, 30, 31, 32, 33, 34, 35, 36, 37, 38]), DEAL).done, [0]);
});

test('the stock gives a card to every column, the empty ones too', () => {
  const after = moved(laidOut(CARDS, 4), DEAL);
  assert.deepEqual([after.stock.length, after.columns.map(({ cards }) => cards.length)], [40, [7, 7, 7, 7, 6, 6, 6, 6, 6, 6]]);
  const wide = lying({ 0: open(1, 2, 3, 4, 5), 1: open(6, 7, 8, 9, 10) }, 4, CARDS.slice(50, 60));
  assert.deepEqual(moved(wide, DEAL).columns.map(({ cards }) => cards.length), [6, 6, 1, 1, 1, 1, 1, 1, 1, 1]);
  assert.equal(dealable(lying({}, 4, [])), false);
});

test('it is stuck only when nothing can move and nothing can be dealt', () => {
  const kings = Object.fromEntries(Array.from({ length: 10 }, (_, index) => [index, open(12)]));
  assert.equal(isStuck(lying(kings, 4, [])), true);
  assert.equal(isStuck(lying(kings, 4, CARDS.slice(0, 10))), false);
  assert.equal(isStuck(lying({ ...kings, 0: open(11) }, 4, [])), false);
});

for (const [level, seed, text] of [[1, 147, ONE_SUIT_WON], [2, 3060, TWO_SUITS_WON]] as const) {
  test(`a deal of ${String(level)} suits is played to the end`, () => {
    assert.ok(WINNABLE.get(level)?.includes(seed));
    assert.equal(isWon(movesOf(text).reduce(moved, laidOut(deckOf(seed), level))), true);
  });
}

test('the deals with one and two suits come from those known to be won', () => {
  const seeds = [1, 2].map(level => WINNABLE.get(level as Level) ?? []);
  assert.ok(seeds.every(known => known.length > 200 && new Set(known).size === known.length));
  const deck = dealt(items => shuffledAs(items, 'spider'), 2);
  assert.ok(seeds[1]?.some(seed => deckOf(seed).join() === deck.join()));
  assert.deepEqual([...dealt(items => shuffledAs(items, 'four'), 4)].sort((one, other) => one - other), CARDS);
});
