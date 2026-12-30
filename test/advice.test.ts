import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advise as adviseBurraco, suggested as burracoMove } from '../src/burraco/advise.ts';
import { BURRACO_RULES } from '../src/burraco/rules.ts';
import { advise as adviseCanasta, suggested as canastaMove } from '../src/canasta/advise.ts';
import { CANASTA_RULES } from '../src/canasta/rules.ts';
import type { Rules } from '../src/game/rules.ts';
import { advise as adviseMachiavelli, suggested as machiavelliMove } from '../src/machiavelli/advise.ts';
import { MACHIAVELLI_RULES } from '../src/machiavelli/rules.ts';
import { advise as advisePinnacola, suggested as pinnacolaMove } from '../src/pinnacola/advise.ts';
import { PINELLA_RULES, PINNACOLA_RULES } from '../src/pinnacola/rules.ts';
import { PINELLA, PINNACOLA } from '../src/pinnacola/variant.ts';
import { advise as adviseScala, suggested as scalaMove } from '../src/scala40/advise.ts';
import { makeMeld } from '../src/scala40/combine.ts';
import { SCALA40 } from '../src/scala40/rules.ts';
import { winner } from '../src/scala40/score.ts';
import { SCOPA } from '../src/scopa/rules.ts';
import { shuffledAs } from '../src/game/random.ts';
import { card, CLUBS, HEARTS, playingGame, seated, SPADES } from './support.ts';

const MOST_MOVES = 6000;

function followed<G, P, T>(rules: Rules<G, P, T>, seed: string, seats: number, suggested: (table: T, seat: number) => P, explained: (table: T, seat: number) => string): G {
  let game = rules.begin(seats, true, deck => shuffledAs(deck, seed));
  for (let move = 0; move < MOST_MOVES; move += 1) {
    if (rules.over(game)) return game;
    const seat = rules.turn(game);
    if (seat === null) {
      game = rules.proceed(game);
      continue;
    }
    const table = rules.table(game, seat);
    if (seat === 0) assert.notEqual(explained(table, seat), '');
    game = rules.play(game, seat, seat === 0 ? suggested(table, seat) : rules.decide(table, seat, [0]));
  }
  throw new Error(`the hand of ${seed} never ended`);
}

for (const seats of [2, 4]) {
  test(`following the advice ends every hand of scala 40 in ${String(seats)}`, () => {
    for (let hand = 0; hand < 12; hand += 1) followed(SCALA40, `scala ${String(hand)}`, seats, scalaMove, (table, seat) => adviseScala(table, seat, String).text);
  });

  test(`following the advice ends every hand of burraco in ${String(seats)}`, () => {
    for (let hand = 0; hand < 12; hand += 1) followed(BURRACO_RULES, `burraco ${String(hand)}`, seats, burracoMove, (table, seat) => adviseBurraco(table, seat, String).text);
  });

  for (const [variant, rules] of [[PINNACOLA, PINNACOLA_RULES], [PINELLA, PINELLA_RULES]] as const) test(`following the advice ends every hand of ${variant.name} in ${String(seats)}`, () => {
    for (let hand = 0; hand < 12; hand += 1) followed(rules, `${variant.name} ${String(hand)}`, seats, (table, seat) => pinnacolaMove(variant, table, seat), (table, seat) => advisePinnacola(variant, table, seat, String).text);
  });

  test(`following the advice ends every hand of canasta in ${String(seats)}`, () => {
    for (let hand = 0; hand < 12; hand += 1) followed(CANASTA_RULES, `canasta ${String(hand)}`, seats, canastaMove, (table, seat) => adviseCanasta(table, seat, String).text);
  });

  test(`following the advice ends every hand of machiavelli in ${String(seats)}`, () => {
    for (let hand = 0; hand < 6; hand += 1) followed(MACHIAVELLI_RULES, `machiavelli ${String(hand)}`, seats, machiavelliMove, (table, seat) => adviseMachiavelli(table, seat, String).text);
  });
}

const RUN = [card(10, HEARTS), card(11, HEARTS), card(12, HEARTS), card(13, HEARTS)];
const LOOSE = card(2, CLUBS);
const OTHER = card(5, SPADES);

function laidOut(...groups: number[][]): ReturnType<typeof SCALA40.table> {
  const game = playingGame([seated([...RUN, LOOSE, OTHER], false), seated([card(9, CLUBS)], false)], [card(3, CLUBS)], [card(4, CLUBS)]);
  game.draft = groups.map((cards, key) => ({ key, cards, at: { x: 0.5, y: 0.5 } }));
  return SCALA40.table(game, 0);
}

test('the advice goes on from what is already laid, in any order', () => {
  assert.deepEqual([...adviseScala(laidOut(), 0, String).cards].sort(), [...RUN].sort());
  assert.deepEqual([...adviseScala(laidOut(RUN.slice(0, 2)), 0, String).cards].sort(), [...RUN].sort());
  assert.match(adviseScala(laidOut([...RUN].reverse()), 0, String).text, /^scarta/);
});

test('cards laid by mistake are to be taken back', () => {
  const { text, cards } = adviseScala(laidOut([LOOSE, OTHER]), 0, String);
  assert.match(text, /^riprendi/);
  assert.deepEqual(cards, [LOOSE, OTHER]);
});

test('cards laid in the wrong groups come back in hand before the card taken from the pile does', () => {
  const melds = [[78, 39, 65, 52], [61, 74, 87, 100], [82, 31, 104], [30, 56, 69, 95], [71, 20, 73]].map(cards => makeMeld(cards));
  const game = playingGame([seated([10, 101, 92, 44, 84, 99, 63], true), seated([card(9, CLUBS)], false)], [card(3, CLUBS)], [card(4, CLUBS)]);
  game.melds = melds.filter(meld => meld !== null);
  game.places = game.melds.map(() => ({ x: 0.5, y: 0.5 }));
  game.draft = [[10], [84, 101, 92]].map((cards, key) => ({ key, cards, at: { x: 0.5, y: 0.5 } }));
  assert.equal(game.melds.length, 5);
  assert.match(adviseScala({ ...SCALA40.table(game, 0), taken: 63 }, 0, String).text, /^riprendi/);
});

test('a single hand of scala 40 goes to the lowest penalty, or to nobody when two share it', () => {
  const closing = { ...playingGame([seated([LOOSE], true), seated([...RUN, OTHER], true), seated([OTHER + 1], true)], [card(3, CLUBS)], [card(4, CLUBS)]), quick: true };
  const ended = SCALA40.play(closing, 0, { type: 'discard', card: LOOSE });
  assert.equal(ended.phase, 'over');
  assert.equal(winner(ended), 0);
  assert.equal(winner({ ...ended, players: ended.players.map(held => ({ ...held, score: 5 })) }), null);
  assert.ok(ended.players.every(({ out }) => !out));
});

test('a single hand of scopa is a whole match', () => {
  const ended = followed(SCOPA, 'scopa', 2, table => SCOPA.decide(table, 0, []), () => 'gioca');
  assert.equal(ended.phase, 'over');
  assert.notEqual(ended.outcome, null);
});
