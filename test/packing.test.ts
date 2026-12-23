import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apart, type Order, outside, packed, swollen, type Wanted } from '../src/client/laying/packing.ts';

const ROCK = [swollen({ x: 100, y: 100, w: 50, h: 80 }, 10)];

test('a group on the piles island moves to the nearest free side', () => {
  assert.deepEqual(outside({ x: 110, y: 150, w: 40, h: 40 }, ROCK, 400, 400), { x: 110, y: 190, w: 40, h: 40 });
  assert.deepEqual(outside({ x: 70, y: 110, w: 40, h: 40 }, ROCK, 400, 400), { x: 50, y: 110, w: 40, h: 40 });
});

test('a group clear of the island stays where it is', () => {
  assert.deepEqual(outside({ x: 300, y: 300, w: 40, h: 40 }, ROCK, 400, 400), { x: 300, y: 300, w: 40, h: 40 });
});

test('the island pushes a group only to sides inside the table', () => {
  assert.deepEqual(outside({ x: 110, y: 150, w: 40, h: 40 }, ROCK, 400, 200), { x: 160, y: 150, w: 40, h: 40 });
});

test('a group moves to the nearest place clear of everything, and stays when there is none', () => {
  const taken = [{ x: 0, y: 0, w: 60, h: 40 }, { x: 60, y: 0, w: 60, h: 40 }, { x: 0, y: 40, w: 60, h: 40 }];
  assert.deepEqual(outside({ x: 5, y: 5, w: 60, h: 40 }, taken, 120, 90), { x: 60, y: 40, w: 60, h: 40 });
  assert.deepEqual(outside({ x: 5, y: 45, w: 60, h: 40 }, taken, 120, 200), { x: 5, y: 80, w: 60, h: 40 });
  assert.deepEqual(outside({ x: 5, y: 5, w: 60, h: 40 }, taken, 100, 70), { x: 5, y: 5, w: 60, h: 40 });
});

const ISLAND = { x: 170, y: 40, w: 180, h: 110 };

function crowd(count: number): Wanted[] {
  return Array.from({ length: count }, (_, index) => ({ key: String(index), box: { x: 20 + 37 * (index % 5), y: 60 + 11 * (index % 3), w: 60 + 8 * (index % 4), h: 50 }, held: false }));
}

function shown(count: number, order: Order): { readonly clear: boolean; readonly inner: ReturnType<typeof swollen>[] } {
  const { boxes, clear } = packed(crowd(count), ISLAND, 530, 170, order);
  assert.equal(boxes.size, count);
  return { clear, inner: [...boxes.values()].map(box => swollen(box, -4)) };
}

test('gathered groups fit on a table where the nearest places run out', () => {
  assert.equal(shown(16, 'placed').clear, false);
  const { clear, inner } = shown(16, 'gathered');
  assert.equal(clear, true);
  for (const [index, box] of inner.entries()) assert.ok([ISLAND, ...inner.slice(index + 1)].every(other => apart(box, other)));
});

test('groups with no place left stay off the piles', () => {
  const { clear, inner } = shown(40, 'gathered');
  assert.equal(clear, false);
  for (const box of inner) assert.ok(apart(box, ISLAND));
});
