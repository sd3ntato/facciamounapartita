import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asked, awaited, rematch } from '../src/client/rematch.ts';
import type { AnyView } from '../src/views.ts';

function table(you: number | null, offline: readonly string[] = []): AnyView {
  return { you, size: 4, quick: false, daily: null, cup: null, past: 0, seats: ['Anna', 'Bea', 'Ciro', 'Dina'].map(name => ({ name, online: !offline.includes(name), bot: false, covered: false, profile: null })), table: null };
}

test('the result tells who asked for a rematch and who is missing', () => {
  assert.equal(rematch(table(0), []), '');
  assert.equal(rematch(table(0), [1]), 'Bea vuole la rivincita');
  assert.equal(rematch(table(0), [1, 2, 3]), 'Bea, Ciro e Dina vogliono la rivincita');
  assert.deepEqual([rematch(table(0), [0]), awaited(table(0), [0])], ['', ['Bea', 'Ciro', 'Dina']]);
  assert.deepEqual([asked(table(0), []), asked(table(0), [1]), asked(table(0), [0, 1]), asked(table(null), [1])], [false, true, false, false]);
  assert.deepEqual([awaited(table(0), [1]), awaited(table(0), [0, 1, 2, 3]), awaited(table(null), [1])], [[], [], []]);
  assert.equal(rematch(table(null), [0, 1, 2]), 'manca Dina');
});

test('who left is not waited for, and the way back to the lobby is told', () => {
  const warning = 'qualcuno è uscito: con la rivincita si torna in sala';
  assert.equal(rematch(table(0, ['Dina']), []), warning);
  assert.equal(rematch(table(0, ['Dina']), [3]), warning);
  assert.equal(rematch(table(0, ['Dina']), [1, 3]), `Bea vuole la rivincita\n${warning}`);
  assert.equal(rematch(table(0, ['Dina']), [0, 1]), warning);
  assert.deepEqual(awaited(table(0, ['Dina']), [0, 1]), ['Ciro']);
  assert.equal(rematch(table(0, ['Dina']), [0, 1, 2]), 'qualcuno è uscito: premi di nuovo rivincita per tornare in sala');
  assert.equal(rematch(table(null, ['Dina']), [0, 1, 2]), '');
  const whole = table(0);
  const covered: AnyView = { ...whole, seats: whole.seats.map((seat, index) => (index === 3 ? { ...seat, bot: true, covered: true, profile: null } : seat)) };
  assert.deepEqual([rematch(covered, [0]), awaited(covered, [0])], [warning, ['Bea', 'Ciro']]);
});
