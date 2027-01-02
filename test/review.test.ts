import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BRISCOLA } from '../src/briscola/rules.ts';
import { isRedThree } from '../src/canasta/meld.ts';
import { CANASTA_RULES } from '../src/canasta/rules.ts';
import { CUCU } from '../src/cucu/rules.ts';
import { entry } from '../src/game/errors.ts';
import type { Studied } from '../src/game/kin.ts';
import { shuffledAs, shufflesOf } from '../src/game/random.ts';
import type { Recording, Step } from '../src/game/recording.ts';
import type { Rules } from '../src/game/rules.ts';
import { MARAFONE } from '../src/marafone/rules.ts';
import { RAMINO } from '../src/ramino/rules.ts';
import { named } from '../src/review/naming.ts';
import type { Report } from '../src/review/report.ts';
import { gradeOf, type Patience } from '../src/review/review.ts';
import { CANASTA_STUDY, REVIEWERS } from '../src/review/studies.ts';
import { SCALA40 } from '../src/scala40/rules.ts';
import { SCOPA } from '../src/scopa/rules.ts';

const HASTE: Patience = { time: 0, total: 0, least: 3, most: 3 };

function recorded<G, P, T>(rules: Rules<G, P, T>, seats: number, seed: string): Recording<G> {
  let game = rules.begin(seats, false, items => shuffledAs(items, seed));
  const start = structuredClone(game);
  const steps: Step[] = [];
  for (;;) {
    while (rules.rest(game) !== null) game = rules.proceed(game);
    const seat = rules.turn(game);
    if (seat === null) return { id: seed, at: 0, start, steps };
    const play = rules.decide(rules.table(game, seat), seat, []);
    steps.push({ seat, by: seat === 0 ? 'person' : 'easy', after: 0, play: structuredClone(play) });
    game = rules.play(game, seat, play);
  }
}

function reportsOf(game: Studied, ...recordings: readonly unknown[]): Report[] {
  const reports: Report[] = [];
  REVIEWERS[game].review({ game, recordings, you: 0 }, report => { reports.push(report); }, HASTE);
  return reports;
}

void test('a hand of every kind can be reviewed from the first move to the last', () => {
  const hands: readonly (readonly [Studied, unknown])[] = [
    ['briscola', recorded(BRISCOLA, 2, 'a')], ['scopa', recorded(SCOPA, 2, 'b')], ['marafone', recorded(MARAFONE, 4, 'c')],
    ['ramino', recorded(RAMINO, 2, 'd')], ['scala40', recorded(SCALA40, 3, 'e')], ['cucu', recorded(CUCU, 3, 'f')],
  ];
  for (const [game, recording] of hands) {
    const [shots, ...rest] = reportsOf(game, recording);
    assert.equal(shots?.type, 'shots');
    assert.ok(shots.shots.length > 0, game);
    const judged = rest.filter(report => report.type === 'judged');
    assert.ok(judged.some(({ verdict }) => verdict !== null), game);
    for (const { chance, verdict, index } of judged) {
      assert.ok(chance >= 0 && chance <= 1, game);
      if (verdict === null) continue;
      assert.equal(shots.shots[index]?.seat, 0);
      assert.equal(verdict.better !== null, verdict.grade === 'inaccurate' || verdict.grade === 'mistake');
      assert.equal(verdict.line.length > 0, verdict.better !== null);
    }
    assert.equal(rest.at(-1)?.type, 'done');
  }
});

void test('the hands of a match are reviewed one after the other', () => {
  const hands = [recorded(BRISCOLA, 2, 'a'), recorded(BRISCOLA, 2, 'b')];
  const [shots, ...rest] = reportsOf('briscola', ...hands);
  assert.equal(shots?.type, 'shots');
  assert.deepEqual(shots.deals, [0, 40]);
  assert.equal(shots.shots.length, 80);
  const judged = rest.filter(report => report.type === 'judged');
  assert.ok(judged.every(({ index }, order) => order === 0 || index > (judged[order - 1]?.index ?? 0)));
  assert.ok(judged.some(({ index, verdict }) => index >= 40 && verdict !== null));
  assert.equal(judged.at(-1)?.index, 80);
});

void test('cards put down a group at a time are told once each, and those taken back too', () => {
  const { start, steps, ...rest } = recorded(RAMINO, 2, 'g');
  const [draw] = steps;
  assert.ok(draw !== undefined);
  const { seat } = draw;
  const game = RAMINO.play(structuredClone(start), seat, draw.play as Parameters<typeof RAMINO.play>[2]);
  const hand = entry(game.players, seat, 'player').hand;
  const at = { x: 0, y: 0 };
  const staged = (...sizes: readonly number[]): Step => ({ ...draw, play: { type: 'stage', groups: sizes.map((size, key) => ({ key, cards: hand.slice(key * 3, key * 3 + size), at })), live: false } });
  const [shots] = reportsOf('ramino', { ...rest, start, steps: [draw, staged(3), staged(3, 3), staged(3)] });
  assert.equal(shots?.type, 'shots');
  assert.deepEqual(shots.shots.slice(1).map(({ move }) => [move.type, move.cards]), [['lay', hand.slice(0, 3)], ['lay', hand.slice(3, 6)], ['recall', hand.slice(3, 6)]]);
});

void test('nobody else’s cards are told', () => {
  const [shots] = reportsOf('ramino', recorded(RAMINO, 2, 'g'));
  assert.equal(shots?.type, 'shots');
  for (const { before } of shots.shots) assert.ok(!('stock' in before) || typeof before.stock === 'number');
});

void test('a loss within the noise is not blamed', () => {
  assert.equal(gradeOf(0, 1, 10, true), 'best');
  assert.equal(gradeOf(1, 1, 10, false), 'good');
  assert.equal(gradeOf(2, 0.5, 10, false), 'inaccurate');
  assert.equal(gradeOf(4, 0.5, 10, false), 'mistake');
});

void test('a move is told by its cards and its amount', () => {
  assert.deepEqual(named({ type: 'lay', card: 3, take: [1, 2] }), { type: 'lay', cards: [3, 1, 2], amount: null });
  assert.deepEqual(named({ type: 'raise', by: 5 }), { type: 'raise', cards: [], amount: 5 });
  assert.deepEqual(named({ type: 'stage', groups: [{ cards: [4, 5] }, { cards: [6] }] }).cards, [4, 5, 6]);
});

void test('a guessed canasta deal never leaves a red three in a hand', () => {
  for (let seed = 0; seed < 40; seed += 1) {
    const game = CANASTA_RULES.begin(4, false, shufflesOf(`deal ${String(seed)}`));
    CANASTA_STUDY.veil(game, 0, `guess ${String(seed)}`);
    assert.ok(!game.players.some(({ hand }) => hand.some(isRedThree)));
    assert.equal(new Set([...game.stock, ...game.players.flatMap(({ hand }) => hand)]).size, game.stock.length + game.players.reduce((sum, { hand }) => sum + hand.length, 0));
  }
});
