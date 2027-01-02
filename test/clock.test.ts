import assert from 'node:assert/strict';
import test from 'node:test';
import { ofDay } from '../src/client/boast.ts';
import { clock } from '../src/solitaire/clock.ts';

test('the time of a solitaire reads like a clock', () => {
  assert.deepEqual([0, 9_400, 60_000, 380_000, 3_600_000, 3_725_000].map(clock), ['0:00', '0:09', '1:00', '6:20', '1:00:00', '1:02:05']);
});

test('the day of a challenge takes the right article', () => {
  assert.deepEqual(['2027-01-02', '2027-01-08', '2027-01-11', '2027-01-18'].map(ofDay), ['del 2 gennaio', 'dell’8 gennaio', 'dell’11 gennaio', 'del 18 gennaio']);
});
