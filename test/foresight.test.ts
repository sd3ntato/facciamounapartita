import assert from 'node:assert/strict';
import test from 'node:test';
import { BRISCOLA } from '../src/briscola/rules.ts';
import { SIGHT } from '../src/briscola/foresee.ts';
import { redeal } from '../src/game/foresight.ts';
import { shuffledAs } from '../src/game/random.ts';
import type { Rules } from '../src/game/rules.ts';
import { SCALA40 } from '../src/scala40/rules.ts';
import { ASSO, SCOPA } from '../src/scopa/rules.ts';
import { PERDERE, TRESSETTE } from '../src/tressette/rules.ts';
import { apply, filled } from './support.ts';

function wins<G, P, T>(rules: Rules<G, P, T>, games: number): number {
  let won = 0;
  for (let round = 0; round < games; round += 1) {
    let shuffles = 0;
    const shuffle = <C>(items: readonly C[]): C[] => shuffledAs(items, `${String(Math.floor(round / 2))} ${String(shuffles += 1)}`);
    const medium = round % 2;
    let game = rules.begin(2, false, shuffle);
    while (!rules.over(game)) {
      const turn = rules.turn(game);
      if (rules.rest(game) !== null) game = rules.proceed(game);
      else if (turn === null) game = rules.next(game, shuffle);
      else if (turn === medium && rules.ponder !== null) game = rules.play(game, turn, rules.ponder(game, turn));
      else game = rules.play(game, turn, rules.decide(rules.table(game, turn), turn, []));
    }
    if (rules.winners(game).includes(medium)) won += 1;
  }
  return won;
}

test('the medium bot beats the easy one', () => {
  assert.ok(wins(BRISCOLA, 300) > 155);
  assert.ok(wins(SCOPA, 60) > 33);
  assert.ok(wins(TRESSETTE, 40) > 21);
  assert.ok(wins(ASSO, 60) > 33);
  assert.ok(wins(PERDERE, 60) > 33);
});

test('the medium bot imagines the cards it cannot see, and leaves its own and the known ones in place', () => {
  const game = BRISCOLA.begin(4, false, items => shuffledAs(items, 'a'));
  const seen = new Set<string>();
  for (let world = 0; world < 20; world += 1) {
    const copy = SIGHT.copy(game);
    redeal(copy, 1, SIGHT.known(game, 1), String(world));
    assert.deepEqual(copy.players[1], game.players[1]);
    assert.equal(copy.stock[0], game.trump);
    const cards = [...copy.stock, ...copy.players.flatMap(({ hand }) => hand)];
    assert.deepEqual([cards.length, new Set(cards).size], [40, 40]);
    seen.add(String(copy.players[0]?.hand));
  }
  assert.ok(seen.size > 15);
});

test('what the medium bot plays does not depend on where the hidden cards are', () => {
  const game = BRISCOLA.begin(2, false, items => shuffledAs(items, 'b'));
  const other = SIGHT.copy(game);
  redeal(other, 0, SIGHT.known(game, 0), 'elsewhere');
  const chosen = (from: typeof game): Set<string> => new Set(Array.from({ length: 30 }, () => JSON.stringify(BRISCOLA.ponder?.(from, 0))));
  const [one, two] = [chosen(game), chosen(other)];
  assert.ok([...one].some(play => two.has(play)));
});

test('only the games that have a medium bot take one', () => {
  assert.equal(SCALA40.ponder, null);
  const room = filled(['Anna']);
  assert.throws(() => { apply(room, 0, { type: 'bot', level: 'medium' }); }, /non c’è ancora/);
  assert.equal(room.seats.length, 1);
});
