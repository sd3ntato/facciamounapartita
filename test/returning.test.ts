import assert from 'node:assert/strict';
import test from 'node:test';
import { returning } from '../src/returning.ts';

test('who comes back is told apart from who is new, by how long they were away', () => {
  assert.equal(returning(null, '2026-12-24'), 'new');
  assert.deepEqual(['2026-12-25', '2026-12-24', '2026-12-23', '2026-12-22', '2026-12-17', '2026-12-16', '2025-12-24'].map(last => returning(last, '2026-12-24')), ['today', 'today', 'yesterday', 'week', 'week', 'longer', 'longer']);
  assert.equal(returning('2026-12-31', '2027-01-01'), 'yesterday');
  assert.throws(() => returning('ieri', '2026-12-24'));
});
