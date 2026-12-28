import assert from 'node:assert/strict';
import test from 'node:test';
import { BRISCOLA } from '../src/briscola/rules.ts';
import { BURRACO_RULES } from '../src/burraco/rules.ts';
import { challengeBoast } from '../src/client/boast.ts';
import { apply } from '../src/game/command.ts';
import { challenged, standing } from '../src/game/daily.ts';
import { decent } from '../src/game/decency.ts';
import { bondOf } from '../src/game/pairing.ts';
import { shuffledAs } from '../src/game/random.ts';
import type { Room } from '../src/game/room.ts';
import type { Rules } from '../src/game/rules.ts';
import { SCALA40 } from '../src/scala40/rules.ts';
import { SCOPA } from '../src/scopa/rules.ts';
import { TRESSETTE } from '../src/tressette/rules.ts';

function room<G, P, T>(rules: Rules<G, P, T>, seed: string): Room<G> {
  return challenged(rules, { name: 'Anna', account: null }, { id: 'x', day: '2026-12-24', seed, shuffles: 0 });
}

function playedOut<G, P, T>(rules: Rules<G, P, T>, seed: string): Room<G> {
  const played = room(rules, seed);
  for (;;) {
    const { game } = played;
    if (game === null) throw new Error('the challenge has no game');
    if (rules.over(game)) return played;
    const turn = rules.turn(game);
    if (rules.rest(game) !== null) played.game = rules.proceed(game);
    else if (turn === null) apply(rules, played, 0, { type: 'next' }, () => true);
    else apply(rules, played, turn, { type: 'play', play: rules.decide(rules.table(game, turn), turn, [0]) }, () => true);
  }
}

function repeats<G, P, T>(rules: Rules<G, P, T>): void {
  assert.deepEqual(room(rules, 'a').game, room(rules, 'a').game);
  assert.notDeepEqual(room(rules, 'a').game, room(rules, 'b').game);
  const [one, two] = [playedOut(rules, 'a'), playedOut(rules, 'a')];
  assert.deepEqual(one.game, two.game);
  assert.throws(() => { apply(rules, one, 0, { type: 'next' }, () => true); }, /una volta sola/);
}

test('the same day has the same cards to the end of the match, in every game', () => {
  repeats(BRISCOLA);
  repeats(SCOPA);
  repeats(TRESSETTE);
});

test('the first hand of the day is the same in the games with two decks', () => {
  assert.deepEqual(room(SCALA40, 'a').game, room(SCALA40, 'a').game);
  assert.deepEqual(room(BURRACO_RULES, 'a').game, room(BURRACO_RULES, 'a').game);
});

test('a repeated shuffle keeps every card and moves each one everywhere', () => {
  const cards = Array.from({ length: 40 }, (_, id) => id);
  const places = new Set<number>();
  for (let seed = 0; seed < 600; seed += 1) {
    const mixed = shuffledAs(cards, String(seed));
    assert.deepEqual([...mixed].sort((a, b) => a - b), cards);
    places.add(mixed.indexOf(0));
  }
  assert.equal(places.size, 40);
});

test('who is ahead by more is better, and at scala 40 the points are penalties', () => {
  const briscola = playedOut(BRISCOLA, 'a').game;
  const scala = room(SCALA40, 'a').game;
  if (briscola === null || scala === null) throw new Error('there is no game');
  const { own, other, margin } = standing(BRISCOLA, bondOf('briscola'), briscola);
  assert.deepEqual([own + other, margin], [120, own - other]);
  scala.players.forEach((player, seat) => { player.score = seat === 0 ? 35 : 104; });
  assert.deepEqual(standing(SCALA40, bondOf('scala40'), scala), { own: 35, other: 104, margin: 69 });
});

test('rude names stay out of the ranking, ordinary ones do not', () => {
  for (const name of ['Cazzone', 'c4zz0', 'm e r d a', 'str0nzo', 'figa', 'Porco Dio', 'Dio cane', 'P u t t a n a', 'xx hitler']) assert.equal(decent(name), false, name);
  for (const name of ['Anna', 'Federica', 'Ignazio', 'Figaro', 'Cazzaniga', 'Paolo Negri', 'Claudio', 'Nicolò', 'Smeralda', 'Luca70', 'Radio', 'Culosi', 'Mario Cazzola', 'Cazorla', 'Troiani', 'Bocchino', 'Minchillo', 'Claudio Canali', 'Claudio Porcu', 'Claudio Boiardi', 'Gianni Gerardi', 'Marco Glionna', 'Tom Erdas', 'Eva Fabbri', 'Al']) assert.equal(decent(name), true, name);
});

test('the shared challenge tells the day, the score and the place', () => {
  const ranking = { day: '2026-12-24', place: 3, players: 43, own: 74, other: 46, margin: 28, name: null, best: [] };
  assert.equal(challengeBoast('briscola', ranking).text, 'Sfida del 24 dicembre a briscola: 74 a 46, 3° su 43. Con le stesse carte sai fare di meglio?');
  assert.equal(challengeBoast('briscola', { ...ranking, place: 1, players: 1 }).text, 'Sfida del 24 dicembre a briscola: 74 a 46. Con le stesse carte sai fare di meglio?');
});
