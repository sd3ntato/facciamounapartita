import assert from 'node:assert/strict';
import test from 'node:test';
import { boastOf } from '../src/client/boast.ts';

test('the result is told from the side of who shares it', () => {
  assert.equal(boastOf('tressette', 1, false, { winners: [1], points: [14, 21] }).text, 'Ho vinto 21 a 14 a tressette! Prova a battermi');
  assert.equal(boastOf('tressette', 0, false, { winners: [1], points: [14, 21] }).text, 'Ho perso 14 a 21 a tressette. Vendicami tu');
  assert.equal(boastOf('briscola', 0, false, { winners: [], points: [60, 60] }).text, 'Pari a briscola, 60 a 60. Tu sai fare di meglio?');
  assert.equal(boastOf('scopa', 2, true, { winners: [0, 2], points: [11, 8, 11, 8] }).text, 'Abbiamo vinto 11 a 8 a scopa! Provate a batterci');
  assert.equal(boastOf('briscola', 0, false, { winners: [2], points: [30, 40, 50] }).text, 'Ho perso 30 a 50 a briscola. Vendicami tu');
  assert.deepEqual([0, 2].map(you => boastOf('briscola', you, false, { winners: [], points: [45, 45, 30] }).line), ['pari a briscola', 'ho perso a briscola']);
});

test('scala 40 counts penalties, so its result has no score, and a score below zero is still readable', () => {
  assert.deepEqual(boastOf('scala40', 0, false, { winners: [0], points: null }), { text: 'Ho vinto a scala 40! Prova a battermi', line: 'ho vinto a', big: 'scala 40', dare: 'prova a battermi' });
  assert.deepEqual(boastOf('la-fiera', 0, false, { winners: [0], points: null }), { text: 'Ho vinto alla fiera! Prova a battermi', line: 'ho vinto alla', big: 'fiera', dare: 'prova a battermi' });
  assert.equal(boastOf('burraco', 0, false, { winners: [0], points: [2100, -50] }).big, '2100 a -50');
  assert.equal(boastOf('burraco', 0, false, { winners: [0], points: [2100, 900] }).big, '2100 – 900');
});

test('where the fewest points win, the rival is the one with the fewest', () => {
  assert.equal(boastOf('tressette-a-perdere', 0, false, { winners: [0], points: [4, 21, 9, 12] }).text, 'Ho vinto 4 a 9 a tressette a perdere! Prova a battermi');
  assert.equal(boastOf('tressette-a-perdere', 2, false, { winners: [3], points: [3, 5, 3, 0] }).text, 'Ho perso 3 a 0 a tressette a perdere. Vendicami tu');
  assert.equal(boastOf('tressette-a-perdere', 0, false, { winners: [0, 1], points: [1, 1, 3, 6] }).text, 'Ho vinto 1 a 3 a tressette a perdere! Prova a battermi');
  assert.equal(boastOf('asso-piglia-tutto', 0, false, { winners: [0], points: [11, 8] }).text, 'Ho vinto 11 a 8 ad asso piglia tutto! Prova a battermi');
});
