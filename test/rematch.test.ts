import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rematch } from '../src/client/briscola/rematch.ts';
import type { AnyView } from '../src/views.ts';

function table(you: number | null, offline: readonly string[] = []): AnyView {
  return { you, size: 4, seats: ['Anna', 'Bea', 'Ciro', 'Dina'].map(name => ({ name, online: !offline.includes(name), bot: false, covered: false })), table: null };
}

test('the result tells who asked for a rematch and who is missing', () => {
  assert.equal(rematch(table(0), []), '');
  assert.equal(rematch(table(0), [1]), 'Bea vuole la rivincita');
  assert.equal(rematch(table(0), [1, 2, 3]), 'Bea, Ciro e Dina vogliono la rivincita');
  assert.equal(rematch(table(0), [0]), 'mancano Bea, Ciro e Dina');
  assert.equal(rematch(table(0), [0, 1, 2]), 'manca Dina');
  assert.equal(rematch(table(null), [0, 1, 2]), 'manca Dina');
});

test('who left is not waited for, and the way back to the lobby is told', () => {
  const warning = 'qualcuno è uscito: con la rivincita si torna in sala';
  assert.equal(rematch(table(0, ['Dina']), []), warning);
  assert.equal(rematch(table(0, ['Dina']), [3]), warning);
  assert.equal(rematch(table(0, ['Dina']), [1, 3]), `Bea vuole la rivincita\n${warning}`);
  assert.equal(rematch(table(0, ['Dina']), [0, 1]), `manca Ciro\n${warning}`);
  assert.equal(rematch(table(0, ['Dina']), [0, 1, 2]), 'qualcuno è uscito: premi di nuovo rivincita per tornare in sala');
  assert.equal(rematch(table(null, ['Dina']), [0, 1, 2]), '');
  const whole = table(0);
  const covered: AnyView = { ...whole, seats: whole.seats.map((seat, index) => (index === 3 ? { ...seat, bot: true, covered: true } : seat)) };
  assert.equal(rematch(covered, [0]), `mancano Bea e Ciro\n${warning}`);
});
